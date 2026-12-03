import express from "express";
import { getDb, rowToProduct } from "../db.js";
import { requireAdmin } from "../middleware/security.js";
import { sanitizeText } from "../../src/utils/security.js";

const router = express.Router();

const ALLOWED_TIERS = [
  "Atelier Silver Patron",
  "Atelier Gold Patron",
  "Atelier VIP Circle",
  "Atelier Manager",
  "Atelier Owner",
];

// GET /api/admin/dashboard — Complete live database overview for Admins only (never exposes password hashes)
router.get("/admin/dashboard", requireAdmin, (_req, res) => {
  const db = getDb();

  // 1. Products KPIs
  const productRows = db.prepare("SELECT * FROM products ORDER BY rowid ASC").all();
  const products = productRows.map(rowToProduct);

  let totalStockUnits = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let catalogValue = 0;

  for (const p of products) {
    const qty = Number(p.stockQuantity) || 0;
    totalStockUnits += qty;
    catalogValue += (Number(p.price) || 0) * qty;
    if (!p.inStock) outOfStockCount++;
    if (qty > 0 && qty <= 3) lowStockCount++;
  }

  // 2. Users (strictly excluding salt & password_hash) + order aggregations
  const orderStatsRows = db
    .prepare(
      "SELECT user_id, COUNT(*) as orders_count, COALESCE(SUM(total), 0) as total_spent FROM orders WHERE user_id IS NOT NULL GROUP BY user_id"
    )
    .all();
  const statsByUser = new Map(orderStatsRows.map((r) => [r.user_id, r]));

  const usersRows = db
    .prepare(
      "SELECT id, email, name, phone, instagram, role, tier, aura_points, is_super_admin, created_at FROM users ORDER BY is_super_admin DESC, rowid DESC"
    )
    .all();

  const users = usersRows.map((u) => {
    const st = statsByUser.get(u.id);
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      instagram: u.instagram,
      role: u.role,
      tier: u.tier,
      auraPoints: Number(u.aura_points) || 0,
      isSuperAdmin: Boolean(u.is_super_admin),
      createdAt: u.created_at,
      ordersCount: st ? Number(st.orders_count) : 0,
      totalSpent: st ? Number(st.total_spent) : 0,
    };
  });

  // 3. Orders + Order Items
  const ordersRows = db.prepare("SELECT * FROM orders ORDER BY rowid DESC LIMIT 250").all();
  const getItemsStmt = db.prepare(
    "SELECT product_id as id, name, unit_price as price, metal, size, quantity, image FROM order_items WHERE order_id = ?"
  );

  let ordersRevenue = 0;
  let pendingOrders = 0;
  const orders = ordersRows.map((o) => {
    ordersRevenue += Number(o.total) || 0;
    if ((Number(o.status_step) || 1) < 4) pendingOrders++;
    return {
      id: o.id,
      userId: o.user_id,
      customerName: o.customer_name,
      customerEmail: o.customer_email,
      customerPhone: o.customer_phone,
      shippingAddress: o.shipping_address,
      subtotal: o.subtotal,
      discountAmount: o.discount_amount,
      promoCode: o.promo_code,
      shippingFee: o.shipping_fee,
      total: o.total,
      paymentMethod: o.payment_method,
      paymentId: o.payment_id,
      paymentStatus: o.payment_status,
      status: o.status,
      statusStep: o.status_step,
      trackingNumber: o.tracking_number,
      createdAt: o.created_at,
      items: getItemsStmt.all(o.id),
    };
  });

  // 4. Custom Bespoke Requests (50% Deposit)
  const requestRows = db.prepare("SELECT * FROM custom_requests ORDER BY rowid DESC LIMIT 250").all();
  let bespokeAdvanceTotal = 0;
  let pendingBespokeBalance = 0;
  const customRequests = requestRows.map((r) => {
    bespokeAdvanceTotal += Number(r.advance_paid) || 0;
    if ((Number(r.status_step) || 1) < 4) {
      pendingBespokeBalance += Number(r.balance_due) || 0;
    }
    return {
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      userPhone: r.user_phone,
      shippingAddress: r.shipping_address,
      fullAmount: r.full_amount,
      advancePaid: r.advance_paid,
      balanceDue: r.balance_due,
      paymentMethod: r.payment_method,
      paymentId: r.payment_id,
      status: r.status,
      statusStep: r.status_step,
      estimatedReady: r.estimated_ready,
      createdAt: r.created_at,
      items: JSON.parse(r.items_json || "[]"),
    };
  });

  // 5. Newsletter Subscribers
  const subscribers = db
    .prepare("SELECT email, subscribed_at as subscribedAt FROM newsletter_subscribers ORDER BY rowid DESC")
    .all();

  // 6. Product Reviews (for Admin moderation)
  const reviewRows = db
    .prepare(
      `SELECT pr.*, p.name as product_name, u.email as user_email
       FROM product_reviews pr
       LEFT JOIN products p ON p.id = pr.product_id
       LEFT JOIN users u ON u.id = pr.user_id
       ORDER BY pr.rowid DESC`
    )
    .all();

  const reviews = reviewRows.map((r) => ({
    id: r.id,
    productId: r.product_id,
    productName: r.product_name || r.product_id,
    userId: r.user_id,
    userEmail: r.user_email || "",
    orderId: r.order_id,
    authorName: r.author_name,
    rating: Number(r.rating) || 5,
    title: r.title,
    comment: r.comment,
    createdAt: r.created_at,
  }));

  const totalCustomers = users.filter((u) => u.role === "customer").length;
  const totalAdmins = users.filter((u) => u.role === "admin").length;

  return res.json({
    success: true,
    metrics: {
      totalRevenue: ordersRevenue + bespokeAdvanceTotal,
      ordersRevenue,
      bespokeAdvanceTotal,
      pendingBespokeBalance,
      totalOrders: orders.length,
      pendingOrders,
      totalBespokeRequests: customRequests.length,
      totalCustomers,
      totalAdmins,
      totalUsers: users.length,
      totalSubscribers: subscribers.length,
      totalReviews: reviews.length,
      totalProducts: products.length,
      totalStockUnits,
      lowStockCount,
      outOfStockCount,
      catalogValue,
    },
    users,
    orders,
    customRequests,
    subscribers,
    reviews,
  });
});

// PATCH /api/admin/users/:id — Update patron tier & Aura points (Admin Only)
router.patch("/admin/users/:id", requireAdmin, (req, res) => {
  const userId = String(req.params.id);
  const db = getDb();
  const existing = db.prepare("SELECT id, tier, aura_points FROM users WHERE id = ?").get(userId);
  if (!existing) {
    return res.status(404).json({ success: false, error: "User not found." });
  }

  const nextTier =
    req.body?.tier && ALLOWED_TIERS.includes(req.body.tier) ? req.body.tier : existing.tier;

  let nextPoints = existing.aura_points;
  if (req.body?.auraPoints !== undefined) {
    const parsed = parseInt(req.body.auraPoints, 10);
    if (!Number.isNaN(parsed)) {
      nextPoints = Math.min(1000000, Math.max(0, parsed));
    }
  }

  db.prepare("UPDATE users SET tier = ?, aura_points = ? WHERE id = ?").run(
    nextTier,
    nextPoints,
    userId
  );

  return res.json({ success: true, tier: nextTier, auraPoints: nextPoints });
});

// PATCH /api/admin/requests/:id/status — Update bespoke 50% request stage (Admin Only)
router.patch("/admin/requests/:id/status", requireAdmin, (req, res) => {
  const reqId = String(req.params.id);
  const status = sanitizeText(String(req.body?.status || ""), 80);
  const statusStep = Math.min(4, Math.max(1, parseInt(req.body?.statusStep || 2, 10) || 2));
  const estimatedReady = req.body?.estimatedReady
    ? sanitizeText(String(req.body.estimatedReady), 60)
    : null;

  if (!status) {
    return res.status(400).json({ success: false, error: "Status is required." });
  }

  const db = getDb();
  const existing = db.prepare("SELECT id, estimated_ready FROM custom_requests WHERE id = ?").get(reqId);
  if (!existing) {
    return res.status(404).json({ success: false, error: "Bespoke request not found." });
  }

  db.prepare(
    "UPDATE custom_requests SET status = ?, status_step = ?, estimated_ready = ? WHERE id = ?"
  ).run(status, statusStep, estimatedReady || existing.estimated_ready, reqId);

  return res.json({ success: true });
});

// DELETE /api/admin/newsletter/:email — Remove newsletter subscriber (Admin Only)
router.delete("/admin/newsletter/:email", requireAdmin, (req, res) => {
  const email = sanitizeText(decodeURIComponent(req.params.email || ""), 254).toLowerCase();
  const db = getDb();
  const del = db.prepare("DELETE FROM newsletter_subscribers WHERE email = ?").run(email);
  if (del.changes === 0) {
    return res.status(404).json({ success: false, error: "Subscriber not found." });
  }
  return res.json({ success: true });
});

export default router;
