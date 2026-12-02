import express from "express";
import { getDb } from "../db.js";
import { hashPassword, verifyPassword, signSessionToken, generateId } from "../crypto.js";
import {
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  requireAdmin,
  createRateLimiter,
} from "../middleware/security.js";
import { sanitizeText, isValidEmail } from "../../src/utils/security.js";

const router = express.Router();

const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: "Too many authentication attempts. Please wait a minute and try again.",
});

// Helper to hydrate full user payload (without sensitive salt/password_hash)
export function getUserProfile(db, userId) {
  const user = db
    .prepare(
      "SELECT id, email, name, phone, instagram, role, tier, aura_points, is_super_admin FROM users WHERE id = ?"
    )
    .get(userId);
  if (!user) return null;

  const addresses = db
    .prepare(
      "SELECT id, tag, name, street, city, state, pincode, is_default FROM addresses WHERE user_id = ? ORDER BY is_default DESC, rowid DESC"
    )
    .all(userId)
    .map((a) => ({
      id: a.id,
      tag: a.tag,
      name: a.name,
      street: a.street,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      isDefault: Boolean(a.is_default),
    }));

  const ordersRows = db
    .prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY rowid DESC")
    .all(userId);

  const getItemsStmt = db.prepare(
    "SELECT product_id as id, name, unit_price as price, metal, size, quantity, image FROM order_items WHERE order_id = ?"
  );

  const orders = ordersRows.map((o) => ({
    id: o.id,
    date: o.created_at,
    status: o.status,
    statusStep: o.status_step,
    total: o.total,
    subtotal: o.subtotal,
    shippingFee: o.shipping_fee,
    discount: o.discount_amount,
    paymentMethod: o.payment_method,
    paymentId: o.payment_id,
    trackingNumber: o.tracking_number,
    shippingAddress: o.shipping_address,
    items: getItemsStmt.all(o.id),
  }));

  const customRequests = db
    .prepare("SELECT * FROM custom_requests WHERE user_id = ? ORDER BY rowid DESC")
    .all(userId)
    .map((r) => ({
      id: r.id,
      date: r.created_at,
      userEmail: r.user_email,
      userName: r.user_name,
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
      items: JSON.parse(r.items_json || "[]"),
    }));

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    instagram: user.instagram,
    role: user.role,
    tier: user.tier,
    auraPoints: user.aura_points,
    isSuperAdmin: Boolean(user.is_super_admin),
    addresses,
    orders,
    customRequests,
  };
}

// GET /api/auth/me
router.get("/auth/me", (req, res) => {
  if (!req.user) {
    return res.json({ success: true, user: null, isAdmin: false });
  }
  const db = getDb();
  const profile = getUserProfile(db, req.user.id);
  return res.json({
    success: true,
    user: profile,
    isAdmin: profile?.role === "admin",
  });
});

// POST /api/auth/login
router.post("/auth/login", authRateLimiter, (req, res) => {
  const cleanEmail = sanitizeText(String(req.body?.email || ""), 254).toLowerCase();
  const password = String(req.body?.password || "");

  if (!isValidEmail(cleanEmail) || !password) {
    return res.status(400).json({ success: false, error: "Valid email and password are required." });
  }

  const db = getDb();
  const userRow = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);

  if (!userRow || !verifyPassword(password, userRow.salt, userRow.password_hash)) {
    return res.status(401).json({ success: false, error: "Invalid email or password." });
  }

  const token = signSessionToken({ userId: userRow.id, role: userRow.role });
  setSessionCookie(res, token);

  const profile = getUserProfile(db, userRow.id);
  return res.json({
    success: true,
    user: profile,
    isAdmin: profile.role === "admin",
  });
});

// POST /api/auth/demo (Demo Customer ONLY — never grants admin privileges)
router.post("/auth/demo", authRateLimiter, (req, res) => {
  const db = getDb();
  const demoUser = db
    .prepare("SELECT id, role FROM users WHERE email = ? AND role = 'customer'")
    .get("kiara.sharma@example.com");

  if (!demoUser) {
    return res.status(404).json({ success: false, error: "Demo account not available." });
  }

  const token = signSessionToken({ userId: demoUser.id, role: "customer" });
  setSessionCookie(res, token);

  const profile = getUserProfile(db, demoUser.id);
  return res.json({ success: true, user: profile, isAdmin: false });
});

// POST /api/auth/signup (Strictly creates 'customer' accounts only)
router.post("/auth/signup", authRateLimiter, (req, res) => {
  const cleanName = sanitizeText(String(req.body?.name || ""), 100);
  const cleanEmail = sanitizeText(String(req.body?.email || ""), 254).toLowerCase();
  const cleanPhone = sanitizeText(String(req.body?.phone || ""), 30);
  const password = String(req.body?.password || "");

  if (!cleanName) {
    return res.status(400).json({ success: false, error: "Full name is required." });
  }
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ success: false, error: "Please enter a valid email address." });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, error: "Password must be at least 6 characters." });
  }

  const db = getDb();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(cleanEmail);
  if (existing) {
    return res.status(409).json({
      success: false,
      error: "An account with this email already exists. Please sign in instead.",
    });
  }

  const id = generateId("usr");
  const { salt, hash } = hashPassword(password);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO users (id, email, name, phone, role, tier, aura_points, salt, password_hash, is_super_admin, created_at)
    VALUES (?, ?, ?, ?, 'customer', 'Atelier Silver Patron', 150, ?, ?, 0, ?)
  `).run(id, cleanEmail, cleanName, cleanPhone || "+91 98000 00000", salt, hash, now);

  const token = signSessionToken({ userId: id, role: "customer" });
  setSessionCookie(res, token);

  const profile = getUserProfile(db, id);
  return res.status(201).json({ success: true, user: profile, isAdmin: false });
});

// POST /api/auth/logout
router.post("/auth/logout", (req, res) => {
  clearSessionCookie(res);
  return res.json({ success: true });
});

// Address Management (Authenticated User Only)
router.post("/auth/addresses", requireAuth, (req, res) => {
  const tag = sanitizeText(String(req.body?.tag || "Home"), 40) || "Home";
  const name = sanitizeText(String(req.body?.name || req.user.name), 100);
  const street = sanitizeText(String(req.body?.street || ""), 200);
  const city = sanitizeText(String(req.body?.city || ""), 80);
  const state = sanitizeText(String(req.body?.state || "Maharashtra"), 80);
  const pincode = sanitizeText(String(req.body?.pincode || ""), 20);

  if (!street || !city || !pincode) {
    return res.status(400).json({ success: false, error: "Street, city, and pincode are required." });
  }

  const db = getDb();
  const existingCount = db
    .prepare("SELECT COUNT(*) as cnt FROM addresses WHERE user_id = ?")
    .get(req.user.id).cnt;

  const id = generateId("addr");
  db.prepare(`
    INSERT INTO addresses (id, user_id, tag, name, street, city, state, pincode, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user.id, tag, name, street, city, state, pincode, existingCount === 0 ? 1 : 0);

  const profile = getUserProfile(db, req.user.id);
  return res.status(201).json({ success: true, user: profile });
});

router.delete("/auth/addresses/:id", requireAuth, (req, res) => {
  const db = getDb();
  db.prepare("DELETE FROM addresses WHERE id = ? AND user_id = ?").run(
    String(req.params.id),
    req.user.id
  );
  const profile = getUserProfile(db, req.user.id);
  return res.json({ success: true, user: profile });
});

router.patch("/auth/addresses/:id/default", requireAuth, (req, res) => {
  const db = getDb();
  const addrId = String(req.params.id);
  const owned = db
    .prepare("SELECT id FROM addresses WHERE id = ? AND user_id = ?")
    .get(addrId, req.user.id);

  if (!owned) {
    return res.status(404).json({ success: false, error: "Address not found." });
  }

  db.exec("BEGIN;");
  try {
    db.prepare("UPDATE addresses SET is_default = 0 WHERE user_id = ?").run(req.user.id);
    db.prepare("UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?").run(addrId, req.user.id);
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  const profile = getUserProfile(db, req.user.id);
  return res.json({ success: true, user: profile });
});

// -------------------------------------------------------------
// STAFF & ADMIN ACCESS MANAGEMENT (Strictly Admin Only)
// -------------------------------------------------------------
router.get("/admin/staff", requireAdmin, (req, res) => {
  const db = getDb();
  const admins = db
    .prepare("SELECT email, name, is_super_admin FROM users WHERE role = 'admin' ORDER BY is_super_admin DESC, created_at ASC")
    .all();

  return res.json({
    success: true,
    admins: admins.map((a) => ({
      email: a.email,
      name: a.name,
      isSuperAdmin: Boolean(a.is_super_admin),
    })),
    emails: admins.map((a) => a.email),
  });
});

router.post("/admin/staff", requireAdmin, (req, res) => {
  const cleanEmail = sanitizeText(String(req.body?.email || ""), 254).toLowerCase();
  const passcode = String(req.body?.passcode || "");

  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ success: false, error: "Please enter a valid email address." });
  }
  if (passcode.length < 6) {
    return res.status(400).json({ success: false, error: "Staff passcode must be at least 6 characters." });
  }

  const db = getDb();
  const existing = db.prepare("SELECT id, role, is_super_admin FROM users WHERE email = ?").get(cleanEmail);
  if (existing && existing.role === "admin") {
    return res.status(409).json({ success: false, error: "This email is already an authorized administrator." });
  }

  const { salt, hash } = hashPassword(passcode);
  const now = new Date().toISOString();

  if (existing) {
    // Promote existing customer to admin with the assigned staff passcode
    db.prepare(`
      UPDATE users SET role = 'admin', tier = 'Atelier Manager', salt = ?, password_hash = ? WHERE id = ?
    `).run(salt, hash, existing.id);
  } else {
    const staffName = cleanEmail
      .split("@")[0]
      .replace(/[._]/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());

    db.prepare(`
      INSERT INTO users (id, email, name, phone, role, tier, aura_points, salt, password_hash, is_super_admin, created_at)
      VALUES (?, ?, ?, '+91 98765 00000', 'admin', 'Atelier Manager', 500, ?, ?, 0, ?)
    `).run(generateId("usr_admin"), cleanEmail, staffName, salt, hash, now);
  }

  const admins = db
    .prepare("SELECT email, name, is_super_admin FROM users WHERE role = 'admin' ORDER BY is_super_admin DESC, created_at ASC")
    .all();

  return res.status(201).json({
    success: true,
    emails: admins.map((a) => a.email),
  });
});

router.delete("/admin/staff/:email", requireAdmin, (req, res) => {
  const cleanEmail = sanitizeText(decodeURIComponent(req.params.email || ""), 254).toLowerCase();
  const db = getDb();

  const target = db.prepare("SELECT id, is_super_admin, role FROM users WHERE email = ?").get(cleanEmail);
  if (!target || target.role !== "admin") {
    return res.status(404).json({ success: false, error: "Administrator not found." });
  }
  if (target.is_super_admin) {
    return res.status(403).json({ success: false, error: "The primary Super Admin cannot be removed." });
  }

  // Downgrade back to standard customer immediately (and next request loses admin rights)
  db.prepare("UPDATE users SET role = 'customer', tier = 'Atelier Silver Patron' WHERE id = ?").run(
    target.id
  );

  const admins = db
    .prepare("SELECT email FROM users WHERE role = 'admin' ORDER BY is_super_admin DESC, created_at ASC")
    .all();

  return res.json({
    success: true,
    emails: admins.map((a) => a.email),
  });
});

export default router;
