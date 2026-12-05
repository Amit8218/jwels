import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DB_PATH, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD, UPLOADS_DIR } from "./config.js";
import { hashPassword } from "./crypto.js";
import { PRODUCTS as DEFAULT_PRODUCTS } from "../src/data/products.js";
import { computeProductAvailability } from "../src/utils/productAvailability.js";

let dbInstance = null;

export function getDb() {
  if (dbInstance) return dbInstance;
  return initDatabase();
}

export function initDatabase(customPath = DB_PATH) {
  if (customPath !== ":memory:") {
    fs.mkdirSync(path.dirname(customPath), { recursive: true });
  }
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const db = new DatabaseSync(customPath);
  db.exec("PRAGMA foreign_keys = ON;");
  if (customPath !== ":memory:") {
    db.exec("PRAGMA busy_timeout = 5000;");
    try {
      db.exec("PRAGMA journal_mode = WAL;");
    } catch {
      // Fallback silently on shared/network filesystems where SQLite WAL mmap is restricted
    }
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      instagram TEXT DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('customer', 'admin')),
      tier TEXT NOT NULL DEFAULT 'Silver Member',
      aura_points INTEGER NOT NULL DEFAULT 100,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      is_super_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tag TEXT NOT NULL DEFAULT 'Home',
      name TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER NOT NULL,
      rating REAL NOT NULL DEFAULT 5.0,
      reviews_count INTEGER NOT NULL DEFAULT 1,
      badge TEXT NOT NULL DEFAULT '',
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      availability_mode TEXT NOT NULL DEFAULT 'auto',
      in_stock INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 1,
      images_json TEXT NOT NULL,
      metals_json TEXT NOT NULL,
      sizes_json TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT NOT NULL DEFAULT '',
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      payment_id TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'paid',
      status TEXT NOT NULL,
      status_step INTEGER NOT NULL DEFAULT 2,
      tracking_number TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      name TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      metal TEXT NOT NULL,
      size TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      image TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS custom_requests (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_name TEXT NOT NULL,
      user_email TEXT NOT NULL,
      user_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      full_amount INTEGER NOT NULL,
      advance_paid INTEGER NOT NULL,
      balance_due INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      payment_id TEXT NOT NULL,
      status TEXT NOT NULL,
      status_step INTEGER NOT NULL DEFAULT 2,
      estimated_ready TEXT NOT NULL,
      items_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payment_intents (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      purpose TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_order_id TEXT,
      status TEXT NOT NULL DEFAULT 'created',
      verified_payment_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      email TEXT PRIMARY KEY,
      subscribed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      order_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      UNIQUE(user_id, order_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      brand_name TEXT NOT NULL DEFAULT 'AURA',
      brand_subtitle TEXT NOT NULL DEFAULT 'ATELIER',
      logo_url TEXT NOT NULL DEFAULT '',
      whatsapp_number TEXT NOT NULL DEFAULT '',
      contact_name TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
  `);

  const settingsCols = db.prepare("PRAGMA table_info(store_settings)").all().map((c) => c.name);
  if (!settingsCols.includes("whatsapp_number")) {
    db.exec("ALTER TABLE store_settings ADD COLUMN whatsapp_number TEXT NOT NULL DEFAULT '';");
  }
  if (!settingsCols.includes("contact_name")) {
    db.exec("ALTER TABLE store_settings ADD COLUMN contact_name TEXT NOT NULL DEFAULT '';");
  }

  seedInitialData(db);
  dbInstance = db;
  return db;
}

export function seedProducts(db, clearExisting = false) {
  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT OR REPLACE INTO products (
      id, name, category, price, original_price, rating, reviews_count,
      badge, stock_quantity, availability_mode, in_stock, is_featured,
      images_json, metals_json, sizes_json, description, details_json,
      sort_order, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec("BEGIN;");
  try {
    if (clearExisting) {
      db.exec("DELETE FROM products;");
    }
    DEFAULT_PRODUCTS.forEach((p, idx) => {
      const stock =
        p.stockQuantity !== undefined
          ? p.stockQuantity
          : p.inStock === false
          ? 0
          : idx % 3 === 0
          ? 3
          : idx % 2 === 0
          ? 8
          : 15;
      const mode = p.availabilityMode || "auto";
      const inStock = computeProductAvailability({ stockQuantity: stock, availabilityMode: mode })
        ? 1
        : 0;

      insert.run(
        String(p.id),
        String(p.name),
        String(p.category || "necklaces"),
        Number(p.price || 0),
        Number(p.originalPrice || p.price || 0),
        Number(p.rating || 5.0),
        Number(p.reviewsCount || 1),
        String(p.badge || ""),
        Number(stock),
        mode,
        inStock,
        p.isFeatured === false ? 0 : 1,
        JSON.stringify(p.images || []),
        JSON.stringify(p.metals || ["18K Gold Vermeil"]),
        JSON.stringify(p.sizes || ["One Size"]),
        String(p.description || ""),
        JSON.stringify(p.details || []),
        idx,
        now
      );
    });
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

function seedInitialData(db) {
  const now = new Date().toISOString();

  // 1. Seed products if catalog is empty & migrate retired categories cleanly
  const productCount = db.prepare("SELECT COUNT(*) as cnt FROM products").get().cnt;
  if (productCount === 0) {
    seedProducts(db, false);
  }
  db.exec("UPDATE products SET category = 'necklaces' WHERE category = 'unisex';");

  // 1b. Ensure store branding settings row exists (and upgrade uncustomized legacy defaults)
  const defaultBrand = "GIRL\nwith PEARL";
  const defaultLogo = "/girl-with-pearl-logo.webp";
  const settingsExists = db.prepare("SELECT id FROM store_settings WHERE id = 1").get();
  if (!settingsExists) {
    db.prepare(
      "INSERT INTO store_settings (id, brand_name, brand_subtitle, logo_url, updated_at) VALUES (1, ?, '', ?, ?)"
    ).run(defaultBrand, defaultLogo, now);
  } else {
    db.prepare(
      "UPDATE store_settings SET brand_name = ?, brand_subtitle = '', logo_url = ?, updated_at = ? WHERE id = 1 AND ((brand_name = 'AURA' AND brand_subtitle = 'ATELIER' AND logo_url = '') OR (brand_name = 'Girl With Pearl' AND brand_subtitle = '' AND logo_url = ?))"
    ).run(defaultBrand, defaultLogo, now, defaultLogo);
  }

  // 2. Ensure Super Admin exists & matches .env configuration
  const { salt: saSalt, hash: saHash } = hashPassword(SUPER_ADMIN_PASSWORD);
  const existingSA = db
    .prepare("SELECT id FROM users WHERE email = ? OR is_super_admin = 1")
    .get(SUPER_ADMIN_EMAIL);

  if (!existingSA) {
    db.prepare(`
      INSERT INTO users (id, email, name, phone, role, tier, aura_points, salt, password_hash, is_super_admin, created_at)
      VALUES (?, ?, ?, ?, 'admin', 'Store Owner', 9999, ?, ?, 1, ?)
    `).run("usr_super_admin", SUPER_ADMIN_EMAIL, "Master Admin", "+91 98000 00000", saSalt, saHash, now);
  } else {
    db.prepare(`
      UPDATE users SET email = ?, role = 'admin', is_super_admin = 1, salt = ?, password_hash = ? WHERE id = ?
    `).run(SUPER_ADMIN_EMAIL, saSalt, saHash, existingSA.id);
  }

  // 3. Seed Demo Patron (Kiara Sharma — strictly customer role)
  const demoExists = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get("kiara.sharma@example.com");

  if (!demoExists) {
    const { salt, hash } = hashPassword("DemoPatron#2026");
    db.prepare(`
      INSERT INTO users (id, email, name, phone, instagram, role, tier, aura_points, salt, password_hash, is_super_admin, created_at)
      VALUES (?, ?, ?, ?, ?, 'customer', 'Gold Member', 480, ?, ?, 0, ?)
    `).run(
      "usr_kiara_01",
      "kiara.sharma@example.com",
      "Kiara Sharma",
      "+91 98201 54321",
      "@kiara.atelier",
      salt,
      hash,
      now
    );

    const insAddr = db.prepare(`
      INSERT INTO addresses (id, user_id, tag, name, street, city, state, pincode, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insAddr.run("addr-1", "usr_kiara_01", "Home", "Kiara Sharma", "Flat 804, The Grandeur, Altamount Road", "Mumbai", "Maharashtra", "400026", 1);
    insAddr.run("addr-2", "usr_kiara_01", "Studio / Work", "Kiara Sharma", "Studio 12, Design Quarters, Lower Parel", "Mumbai", "Maharashtra", "400013", 0);

    db.prepare(`
      INSERT INTO orders (id, user_id, customer_name, customer_email, customer_phone, shipping_address, subtotal, discount_amount, shipping_fee, total, payment_method, payment_id, payment_status, status, status_step, tracking_number, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?, ?)
    `).run(
      "AUR-89214",
      "usr_kiara_01",
      "Kiara Sharma",
      "kiara.sharma@example.com",
      "+91 98201 54321",
      "Flat 804, The Grandeur, Altamount Road, Mumbai 400026",
      6280,
      0,
      0,
      6280,
      "UPI (Google Pay)",
      "PAY_DEMO_89214",
      "Delivered",
      4,
      "BLUEDART-98214-IN",
      "Oct 18, 2026"
    );

    const insItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, name, unit_price, metal, size, quantity, image)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insItem.run("AUR-89214", "aura-solitaire-pendant", "The Celestia Solitaire Pendant", 3490, "18K Gold Vermeil", "16-18 Inch Adjustable", 1, "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=600&auto=format&fit=crop");
    insItem.run("AUR-89214", "ridge-dome-hoops", "Aura Bold Dome Hoops", 2790, "18K Gold Vermeil", "18mm Medium", 1, "https://images.unsplash.com/photo-1630019852942-f89202989a59?q=80&w=600&auto=format&fit=crop");

    db.prepare(`
      INSERT INTO custom_requests (id, user_id, user_name, user_email, user_phone, shipping_address, full_amount, advance_paid, balance_due, payment_method, payment_id, status, status_step, estimated_ready, items_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "REQ-782104",
      "usr_kiara_01",
      "Kiara Sharma",
      "kiara.sharma@example.com",
      "+91 98201 54321",
      "Flat 804, The Grandeur, Altamount Road, Mumbai 400026",
      2990,
      1495,
      1495,
      "Instant UPI (50% Deposit)",
      "PAY_ADV_782104",
      "Checking Product Availability",
      2,
      "Nov 14, 2026",
      JSON.stringify([
        {
          id: "signet-star-ring",
          name: "North Star Engraved Signet",
          price: 2990,
          halfPrice: 1495,
          metal: "18K Gold Vermeil",
          size: "US 7",
          quantity: 1,
          image: "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?q=80&w=900&auto=format&fit=crop",
        },
      ]),
      "Nov 02, 2026"
    );
  }

  // Upgrade legacy luxury labels on persisted databases
  db.prepare("UPDATE users SET tier = 'Silver Member' WHERE tier = 'Atelier Silver Patron'").run();
  db.prepare("UPDATE users SET tier = 'Gold Member' WHERE tier = 'Atelier Gold Patron'").run();
  db.prepare("UPDATE users SET tier = 'VIP Member' WHERE tier = 'Atelier VIP Circle'").run();
  db.prepare("UPDATE users SET tier = 'Store Manager' WHERE tier = 'Atelier Manager'").run();
  db.prepare("UPDATE users SET tier = 'Store Owner' WHERE tier = 'Atelier Owner'").run();
  db.prepare("UPDATE orders SET status = 'Preparing Order' WHERE status = 'Handcrafting in Atelier'").run();
  db.prepare("UPDATE custom_requests SET status = 'Checking Product Availability' WHERE status = 'Atelier Handcrafting in Progress'").run();
  db.prepare("UPDATE custom_requests SET status = 'Item Ready — Balance Requested' WHERE status = 'Assay Complete — Balance Requested'").run();
}

export function mapProductRow(row) {
  if (!row) return null;
  const images = JSON.parse(row.images_json || "[]");
  const metals = JSON.parse(row.metals_json || "[]");
  const sizes = JSON.parse(row.sizes_json || "[]");
  const details = JSON.parse(row.details_json || "[]");
  const inStock = computeProductAvailability({
    stockQuantity: row.stock_quantity,
    availabilityMode: row.availability_mode,
  });

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    originalPrice: row.original_price,
    rating: row.rating,
    reviewsCount: row.reviews_count,
    badge: row.badge,
    stockQuantity: row.stock_quantity,
    availabilityMode: row.availability_mode,
    inStock,
    isFeatured: Boolean(row.is_featured),
    images,
    metals,
    sizes,
    description: row.description,
    details,
  };
}

export const rowToProduct = mapProductRow;
export const seedDefaultProducts = (db) => seedProducts(db, false);

export function getUserFullProfile(db, userId) {
  const user = db
    .prepare(
      "SELECT id, email, name, phone, instagram, role, tier, aura_points, is_super_admin FROM users WHERE id = ?"
    )
    .get(userId);
  if (!user) return null;

  const addresses = db
    .prepare("SELECT id, tag, name, street, city, state, pincode, is_default FROM addresses WHERE user_id = ?")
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

  const itemsStmt = db.prepare("SELECT * FROM order_items WHERE order_id = ?");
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
    items: itemsStmt.all(o.id).map((it) => ({
      id: it.product_id,
      name: it.name,
      price: it.unit_price,
      metal: it.metal,
      size: it.size,
      quantity: it.quantity,
      image: it.image,
    })),
  }));

  const reqRows = db
    .prepare("SELECT * FROM custom_requests WHERE user_id = ? ORDER BY rowid DESC")
    .all(userId);

  const customRequests = reqRows.map((r) => ({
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
