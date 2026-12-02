import express from "express";
import crypto from "node:crypto";
import { getDb, rowToProduct } from "../db.js";
import { generateDigits, generateId } from "../crypto.js";
import {
  ALLOW_TEST_PAYMENTS,
  RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET,
} from "../config.js";
import { requireAuth, requireAdmin, createRateLimiter } from "../middleware/security.js";
import { sanitizeText, sanitizeCartQuantity, isValidEmail } from "../../src/utils/security.js";

const router = express.Router();

const FREE_SHIPPING_THRESHOLD = 2499;
const STANDARD_SHIPPING_FEE = 199;
const PROMO_RATES = {
  WELCOME10: 0.1,
  INSTA10: 0.1,
  AURA10: 0.1,
  VIP20: 0.2,
};

const checkoutLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: "Too many checkout requests. Please wait a moment.",
});

// Compute authoritative cart totals directly from SQLite products (never trust client prices)
function calculateOrderTotals(db, items, promoCode = "") {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return { error: "Cart must contain between 1 and 50 items." };
  }

  let subtotal = 0;
  const normalizedItems = [];

  for (const rawItem of items) {
    const productId = String(rawItem?.id || "").trim();
    const quantity = sanitizeCartQuantity(rawItem?.quantity);
    const row = db.prepare("SELECT * FROM products WHERE id = ?").get(productId);
    if (!row) {
      return { error: `Product "${productId}" no longer exists in catalog.` };
    }
    const product = rowToProduct(row);
    const metal = sanitizeText(String(rawItem?.metal || product.metals[0] || "18K Gold Vermeil"), 80);
    const size = sanitizeText(String(rawItem?.size || product.sizes[0] || "One Size"), 60);

    subtotal += product.price * quantity;
    normalizedItems.push({
      product,
      quantity,
      metal,
      size,
      unitPrice: product.price,
      halfPrice: Math.round(product.price / 2),
      image: product.images[0] || "",
    });
  }

  const cleanPromo = sanitizeText(String(promoCode || ""), 32).toUpperCase();
  const discountRate = PROMO_RATES[cleanPromo] || 0;
  const discountAmount = Math.round(subtotal * discountRate);
  const shippingFee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);

  return {
    normalizedItems,
    subtotal,
    discountAmount,
    promoCode: discountRate > 0 ? cleanPromo : "",
    shippingFee,
    total,
  };
}

// POST /api/payments/create-intent
router.post("/payments/create-intent", checkoutLimiter, async (req, res) => {
  const { items, promoCode, purpose = "order" } = req.body || {};
  const db = getDb();

  const calc = calculateOrderTotals(db, items, promoCode);
  if (calc.error) {
    return res.status(400).json({ success: false, error: calc.error });
  }

  let amountToCharge = calc.total;
  if (purpose === "bespoke_deposit") {
    if (!req.user) {
      return res.status(401).json({ success: false, error: "Sign in required for bespoke 50% deposit." });
    }
    amountToCharge = calc.normalizedItems.reduce(
      (sum, item) => sum + item.halfPrice * item.quantity,
      0
    );
  }

  if (amountToCharge <= 0) {
    return res.status(400).json({ success: false, error: "Invalid payment amount." });
  }

  const intentId = generateId("pi");
  const isLiveRazorpay = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

  if (!isLiveRazorpay && !ALLOW_TEST_PAYMENTS) {
    return res.status(503).json({
      success: false,
      error: "Payment gateway credentials are not configured on this production server.",
    });
  }

  let providerOrderId = `order_sim_${generateDigits(8)}`;
  let provider = "sandbox";

  if (isLiveRazorpay) {
    try {
      const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountToCharge * 100, // paise
          currency: "INR",
          receipt: intentId,
        }),
      });
      const rzpData = await rzpRes.json();
      if (!rzpRes.ok || !rzpData.id) {
        return res.status(502).json({
          success: false,
          error: "Failed to create Razorpay order.",
        });
      }
      providerOrderId = rzpData.id;
      provider = "razorpay";
    } catch {
      return res.status(502).json({
        success: false,
        error: "Unable to communicate with payment provider.",
      });
    }
  }

  db.prepare(`
    INSERT INTO payment_intents (id, user_id, amount, currency, purpose, provider, provider_order_id, status, created_at)
    VALUES (?, ?, ?, 'INR', ?, ?, ?, 'created', ?)
  `).run(
    intentId,
    req.user?.id || null,
    amountToCharge,
    purpose === "bespoke_deposit" ? "bespoke_deposit" : "order",
    provider,
    providerOrderId,
    new Date().toISOString()
  );

  return res.json({
    success: true,
    intentId,
    amount: amountToCharge,
    currency: "INR",
    provider,
    providerOrderId,
    razorpayKeyId: isLiveRazorpay ? RAZORPAY_KEY_ID : null,
  });
});

// POST /api/payments/verify
router.post("/payments/verify", checkoutLimiter, (req, res) => {
  const {
    intentId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body || {};

  if (!intentId) {
    return res.status(400).json({ success: false, error: "Payment intent ID required." });
  }

  const db = getDb();
  const intent = db.prepare("SELECT * FROM payment_intents WHERE id = ?").get(String(intentId));
  if (!intent) {
    return res.status(404).json({ success: false, error: "Payment intent not found." });
  }
  if (intent.status === "consumed") {
    return res.status(409).json({ success: false, error: "Payment intent already redeemed." });
  }

  if (intent.provider === "razorpay") {
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, error: "Incomplete Razorpay signature payload." });
    }
    const expectedSig = crypto
      .createHmac("sha256", RAZORPAY_KEY_SECRET)
      .update(`${intent.provider_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const sigBufA = Buffer.from(expectedSig, "utf8");
    const sigBufB = Buffer.from(String(razorpay_signature), "utf8");
    if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
      return res.status(400).json({ success: false, error: "Payment signature verification failed." });
    }
  } else if (!ALLOW_TEST_PAYMENTS) {
    return res.status(403).json({ success: false, error: "Sandbox payment verification disabled." });
  }

  db.prepare("UPDATE payment_intents SET status = 'paid' WHERE id = ?").run(intent.id);
  return res.json({
    success: true,
    verifiedPaymentId: razorpay_payment_id || `PAY_${generateDigits(8)}`,
  });
});

// POST /api/payments/webhook (Razorpay Webhook Verification)
router.post("/payments/webhook", express.raw({ type: "application/json" }), (req, res) => {
  if (!RAZORPAY_WEBHOOK_SECRET) {
    return res.status(503).json({ error: "Webhook secret not configured." });
  }
  const sig = req.headers["x-razorpay-signature"];
  if (!sig) return res.status(400).json({ error: "Missing signature." });

  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : JSON.stringify(req.body || {});
  const expected = crypto
    .createHmac("sha256", RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(sig), "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ error: "Invalid webhook signature." });
  }

  return res.json({ status: "ok" });
});

// POST /api/orders (Atomic Ready-Stock Order Creation + Stock Decrement)
router.post("/orders", checkoutLimiter, (req, res) => {
  const body = req.body || {};
  const {
    items,
    promoCode,
    paymentMethod = "upi",
    paymentMethodLabel,
    paymentIntentId,
    paymentId,
    customer,
  } = body;

  const customerName = sanitizeText(String(customer?.name || req.user?.name || ""), 100);
  const customerEmail = sanitizeText(String(customer?.email || req.user?.email || ""), 254).toLowerCase();
  const customerPhone = sanitizeText(String(customer?.phone || req.user?.phone || ""), 30);
  const shippingAddress = sanitizeText(String(customer?.shippingAddress || ""), 300);

  if (!customerName || !customerPhone || !shippingAddress) {
    return res.status(400).json({ success: false, error: "Name, phone, and shipping address are required." });
  }
  if (customerEmail && !isValidEmail(customerEmail)) {
    return res.status(400).json({ success: false, error: "Invalid customer email." });
  }

  const db = getDb();
  const calc = calculateOrderTotals(db, items, promoCode);
  if (calc.error) {
    return res.status(400).json({ success: false, error: calc.error });
  }

  const isCod = paymentMethod === "cod";
  if (!isCod) {
    if (!paymentIntentId) {
      return res.status(400).json({ success: false, error: "Verified payment intent is required." });
    }
    const intent = db.prepare("SELECT * FROM payment_intents WHERE id = ?").get(String(paymentIntentId));
    if (!intent || intent.status !== "paid" || intent.purpose !== "order") {
      return res.status(400).json({ success: false, error: "Payment has not been verified." });
    }
    if (intent.amount !== calc.total) {
      return res.status(400).json({ success: false, error: "Payment amount mismatch with cart total." });
    }
  }

  const orderId = `AUR-${generateDigits(6)}`;
  const finalPaymentId = isCod
    ? `COD-${generateDigits(6)}`
    : sanitizeText(String(paymentId || `PAY-${generateDigits(8)}`), 60);
  const trackingNumber = `EXP-${generateDigits(5)}-IN`;
  const createdDate = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  db.exec("BEGIN IMMEDIATE;");
  try {
    // Verify stock & atomically decrement inventory
    for (const item of calc.normalizedItems) {
      const freshRow = db.prepare("SELECT * FROM products WHERE id = ?").get(item.product.id);
      const fresh = rowToProduct(freshRow);
      if (!fresh || !fresh.inStock) {
        throw Object.assign(new Error(`"${item.product.name}" is currently sold out.`), { status: 409 });
      }
      if (fresh.availabilityMode === "auto") {
        const upd = db
          .prepare(
            "UPDATE products SET stock_quantity = stock_quantity - ?, in_stock = CASE WHEN stock_quantity - ? <= 0 THEN 0 ELSE 1 END, updated_at = ? WHERE id = ? AND stock_quantity >= ?"
          )
          .run(item.quantity, item.quantity, new Date().toISOString(), item.product.id, item.quantity);

        if (upd.changes === 0) {
          throw Object.assign(
            new Error(`Insufficient stock for "${item.product.name}". Only ${fresh.stockQuantity} remaining.`),
            { status: 409 }
          );
        }
      }
    }

    if (!isCod && paymentIntentId) {
      const consume = db
        .prepare("UPDATE payment_intents SET status = 'consumed' WHERE id = ? AND status = 'paid'")
        .run(String(paymentIntentId));
      if (consume.changes === 0) {
        throw Object.assign(new Error("Payment intent has already been used."), { status: 409 });
      }
    }

    db.prepare(`
      INSERT INTO orders (
        id, user_id, customer_name, customer_email, customer_phone, shipping_address,
        subtotal, discount_amount, promo_code, shipping_fee, total,
        payment_method, payment_id, payment_status, status, status_step, tracking_number, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Handcrafting in Atelier', 2, ?, ?)
    `).run(
      orderId,
      req.user?.id || null,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      calc.subtotal,
      calc.discountAmount,
      calc.promoCode,
      calc.shippingFee,
      calc.total,
      sanitizeText(String(paymentMethodLabel || (isCod ? "Cash on Delivery" : paymentMethod.toUpperCase())), 80),
      finalPaymentId,
      isCod ? "cod_pending" : "paid",
      trackingNumber,
      createdDate
    );

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, name, unit_price, metal, size, quantity, image)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of calc.normalizedItems) {
      insertItem.run(
        orderId,
        item.product.id,
        item.product.name,
        item.unitPrice,
        item.metal,
        item.size,
        item.quantity,
        item.image
      );
    }

    if (req.user) {
      const earnedPoints = Math.round(calc.total * 0.05);
      db.prepare("UPDATE users SET aura_points = aura_points + ? WHERE id = ?").run(
        earnedPoints,
        req.user.id
      );
    }

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    return res.status(err.status || 500).json({
      success: false,
      error: err.message || "Failed to process order.",
    });
  }

  return res.status(201).json({
    success: true,
    order: {
      id: orderId,
      date: createdDate,
      status: "Handcrafting in Atelier",
      statusStep: 2,
      total: calc.total,
      subtotal: calc.subtotal,
      shippingFee: calc.shippingFee,
      discount: calc.discountAmount,
      paymentMethod: sanitizeText(String(paymentMethodLabel || paymentMethod), 80),
      paymentId: finalPaymentId,
      trackingNumber,
      shippingAddress,
      items: calc.normalizedItems.map((i) => ({
        id: i.product.id,
        name: i.product.name,
        price: i.unitPrice,
        metal: i.metal,
        size: i.size,
        quantity: i.quantity,
        image: i.image,
      })),
    },
  });
});

// POST /api/requests (50% Advance Bespoke Commission Checkout — Requires Login)
router.post("/requests", requireAuth, checkoutLimiter, (req, res) => {
  const {
    items,
    paymentIntentId,
    paymentId,
    paymentMethodLabel,
    customer,
  } = req.body || {};

  const userName = sanitizeText(String(customer?.name || req.user.name), 100);
  const userEmail = sanitizeText(String(customer?.email || req.user.email), 254).toLowerCase();
  const userPhone = sanitizeText(String(customer?.phone || req.user.phone), 30);
  const shippingAddress = sanitizeText(String(customer?.shippingAddress || ""), 300);

  if (!userName || !isValidEmail(userEmail) || !userPhone || !shippingAddress) {
    return res.status(400).json({ success: false, error: "Complete patron and delivery details are required." });
  }

  const db = getDb();
  const calc = calculateOrderTotals(db, items, "");
  if (calc.error) {
    return res.status(400).json({ success: false, error: calc.error });
  }

  const fullAmount = calc.subtotal;
  const advancePaid = calc.normalizedItems.reduce(
    (sum, item) => sum + item.halfPrice * item.quantity,
    0
  );
  const balanceDue = Math.max(0, fullAmount - advancePaid);

  if (!paymentIntentId) {
    return res.status(400).json({ success: false, error: "Verified 50% deposit payment intent is required." });
  }

  const intent = db.prepare("SELECT * FROM payment_intents WHERE id = ?").get(String(paymentIntentId));
  if (!intent || intent.status !== "paid" || intent.purpose !== "bespoke_deposit") {
    return res.status(400).json({ success: false, error: "Deposit payment has not been verified." });
  }
  if (intent.amount !== advancePaid) {
    return res.status(400).json({ success: false, error: "Deposit payment amount mismatch." });
  }

  const reqId = `REQ-${generateDigits(6)}`;
  const finalPaymentId = sanitizeText(String(paymentId || `ADV-${generateDigits(8)}`), 60);
  const createdDate = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const storedItems = calc.normalizedItems.map((i) => ({
    id: i.product.id,
    name: i.product.name,
    price: i.unitPrice,
    halfPrice: i.halfPrice,
    metal: i.metal,
    size: i.size,
    quantity: i.quantity,
    image: i.image,
  }));

  db.exec("BEGIN IMMEDIATE;");
  try {
    const consume = db
      .prepare("UPDATE payment_intents SET status = 'consumed' WHERE id = ? AND status = 'paid'")
      .run(String(paymentIntentId));
    if (consume.changes === 0) {
      throw Object.assign(new Error("Deposit payment intent already used."), { status: 409 });
    }

    db.prepare(`
      INSERT INTO custom_requests (
        id, user_id, user_name, user_email, user_phone, shipping_address,
        full_amount, advance_paid, balance_due, payment_method, payment_id,
        status, status_step, estimated_ready, items_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Atelier Handcrafting in Progress', 2, '10-14 Business Days', ?, ?)
    `).run(
      reqId,
      req.user.id,
      userName,
      userEmail,
      userPhone,
      shippingAddress,
      fullAmount,
      advancePaid,
      balanceDue,
      sanitizeText(String(paymentMethodLabel || "UPI 50% Deposit"), 80),
      finalPaymentId,
      JSON.stringify(storedItems),
      createdDate
    );

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    return res.status(err.status || 500).json({ success: false, error: err.message });
  }

  return res.status(201).json({
    success: true,
    request: {
      id: reqId,
      date: createdDate,
      userEmail,
      userName,
      userPhone,
      shippingAddress,
      fullAmount,
      advancePaid,
      balanceDue,
      paymentMethod: sanitizeText(String(paymentMethodLabel || "UPI 50% Deposit"), 80),
      paymentId: finalPaymentId,
      status: "Atelier Handcrafting in Progress",
      statusStep: 2,
      estimatedReady: "10-14 Business Days",
      items: storedItems,
    },
  });
});

// GET /api/orders/all (Admin Only)
router.get("/orders/all", requireAdmin, (req, res) => {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM orders ORDER BY rowid DESC LIMIT 100").all();
  return res.json({ success: true, orders: rows });
});

// PATCH /api/orders/:id/status (Admin Only)
router.patch("/orders/:id/status", requireAdmin, (req, res) => {
  const status = sanitizeText(String(req.body?.status || ""), 80);
  const statusStep = Math.min(4, Math.max(1, parseInt(req.body?.statusStep || 2, 10) || 2));
  const trackingNumber =
    req.body?.trackingNumber !== undefined
      ? sanitizeText(String(req.body.trackingNumber), 60)
      : null;

  if (!status) {
    return res.status(400).json({ success: false, error: "Status is required." });
  }
  const db = getDb();
  const existing = db.prepare("SELECT id, tracking_number FROM orders WHERE id = ?").get(String(req.params.id));
  if (!existing) {
    return res.status(404).json({ success: false, error: "Order not found." });
  }

  db.prepare("UPDATE orders SET status = ?, status_step = ?, tracking_number = ? WHERE id = ?").run(
    status,
    statusStep,
    trackingNumber !== null ? trackingNumber : existing.tracking_number,
    String(req.params.id)
  );
  return res.json({ success: true });
});

export default router;
