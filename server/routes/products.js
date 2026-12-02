import express from "express";
import { getDb, rowToProduct, seedDefaultProducts } from "../db.js";
import { generateId } from "../crypto.js";
import { requireAdmin } from "../middleware/security.js";
import { computeProductAvailability } from "../../src/utils/productAvailability.js";
import {
  sanitizeText,
  sanitizePrice,
  sanitizeStock,
  isValidImageUrl,
} from "../../src/utils/security.js";

const router = express.Router();

const ALLOWED_CATEGORIES = ["necklaces", "rings", "earrings", "bracelets", "unisex"];
const ALLOWED_MODES = ["auto", "force_in_stock", "force_sold_out"];
const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=900&auto=format&fit=crop";

function isAllowedProductImage(url) {
  if (typeof url === "string" && /^\/uploads\/[a-zA-Z0-9._-]+$/.test(url.trim())) {
    return true;
  }
  return isValidImageUrl(url);
}

function sanitizeImageArray(images) {
  if (!Array.isArray(images)) return [FALLBACK_IMG];
  const valid = images.filter((u) => isAllowedProductImage(u));
  return valid.length > 0 ? valid : [FALLBACK_IMG];
}

// GET /api/products (Public Storefront Catalog)
router.get("/products", (req, res) => {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM products ORDER BY rowid ASC").all();
  return res.json({
    success: true,
    products: rows.map(rowToProduct),
  });
});

// POST /api/products (Admin Only)
router.post("/products", requireAdmin, (req, res) => {
  const body = req.body || {};
  const name = sanitizeText(String(body.name || ""), 160);
  if (!name) {
    return res.status(400).json({ success: false, error: "Product name is required." });
  }

  const id = sanitizeText(String(body.id || generateId("aura")), 80);
  const category = ALLOWED_CATEGORIES.includes(body.category) ? body.category : "necklaces";
  const price = sanitizePrice(body.price);
  const originalPrice = sanitizePrice(body.originalPrice || price);
  const badge = sanitizeText(String(body.badge || ""), 60);
  const stockQuantity = sanitizeStock(body.stockQuantity ?? 10);
  const availabilityMode = ALLOWED_MODES.includes(body.availabilityMode)
    ? body.availabilityMode
    : "auto";
  const inStock = computeProductAvailability({ stockQuantity, availabilityMode }) ? 1 : 0;
  const images = sanitizeImageArray(body.images);
  const metals = Array.isArray(body.metals) && body.metals.length > 0
    ? body.metals.map((m) => sanitizeText(String(m), 80)).filter(Boolean)
    : ["18K Gold Vermeil"];
  const sizes = Array.isArray(body.sizes) && body.sizes.length > 0
    ? body.sizes.map((s) => sanitizeText(String(s), 60)).filter(Boolean)
    : ["One Size"];
  const description = sanitizeText(String(body.description || ""), 2000);
  const details = Array.isArray(body.details)
    ? body.details.map((d) => sanitizeText(String(d), 300)).filter(Boolean)
    : [];

  const db = getDb();
  db.prepare(`
    INSERT INTO products (
      id, name, category, price, original_price, rating, reviews_count,
      badge, stock_quantity, availability_mode, in_stock, is_featured,
      images_json, metals_json, sizes_json, description, details_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    name,
    category,
    price,
    originalPrice,
    Number(body.rating || 5.0),
    Number(body.reviewsCount || 1),
    badge,
    stockQuantity,
    availabilityMode,
    inStock,
    body.isFeatured === false ? 0 : 1,
    JSON.stringify(images),
    JSON.stringify(metals),
    JSON.stringify(sizes),
    description,
    JSON.stringify(details),
    new Date().toISOString()
  );

  const created = rowToProduct(db.prepare("SELECT * FROM products WHERE id = ?").get(id));
  return res.status(201).json({ success: true, product: created });
});

// PATCH /api/products/:id (Admin Only)
router.patch("/products/:id", requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = getDb();
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!existing) {
    return res.status(404).json({ success: false, error: "Product not found." });
  }

  const body = req.body || {};
  const name = body.name !== undefined ? sanitizeText(String(body.name), 160) : existing.name;
  if (!name) {
    return res.status(400).json({ success: false, error: "Product name cannot be empty." });
  }

  const category =
    body.category !== undefined && ALLOWED_CATEGORIES.includes(body.category)
      ? body.category
      : existing.category;
  const price = body.price !== undefined ? sanitizePrice(body.price) : existing.price;
  const originalPrice =
    body.originalPrice !== undefined ? sanitizePrice(body.originalPrice) : existing.original_price;
  const badge = body.badge !== undefined ? sanitizeText(String(body.badge), 60) : existing.badge;

  let stockQuantity = existing.stock_quantity;
  if (body.stockDelta !== undefined) {
    const delta = parseInt(body.stockDelta, 10);
    if (!Number.isNaN(delta)) {
      stockQuantity = Math.max(0, existing.stock_quantity + delta);
    }
  } else if (body.stockQuantity !== undefined) {
    stockQuantity = sanitizeStock(body.stockQuantity);
  }

  const availabilityMode =
    body.availabilityMode !== undefined && ALLOWED_MODES.includes(body.availabilityMode)
      ? body.availabilityMode
      : existing.availability_mode;

  const inStock = computeProductAvailability({ stockQuantity, availabilityMode }) ? 1 : 0;

  const imagesJson =
    body.images !== undefined ? JSON.stringify(sanitizeImageArray(body.images)) : existing.images_json;
  const metalsJson =
    body.metals !== undefined && Array.isArray(body.metals)
      ? JSON.stringify(body.metals.map((m) => sanitizeText(String(m), 80)).filter(Boolean))
      : existing.metals_json;
  const sizesJson =
    body.sizes !== undefined && Array.isArray(body.sizes)
      ? JSON.stringify(body.sizes.map((s) => sanitizeText(String(s), 60)).filter(Boolean))
      : existing.sizes_json;
  const description =
    body.description !== undefined
      ? sanitizeText(String(body.description), 2000)
      : existing.description;
  const detailsJson =
    body.details !== undefined && Array.isArray(body.details)
      ? JSON.stringify(body.details.map((d) => sanitizeText(String(d), 300)).filter(Boolean))
      : existing.details_json;

  db.prepare(`
    UPDATE products SET
      name = ?, category = ?, price = ?, original_price = ?, badge = ?,
      stock_quantity = ?, availability_mode = ?, in_stock = ?,
      images_json = ?, metals_json = ?, sizes_json = ?,
      description = ?, details_json = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    category,
    price,
    originalPrice,
    badge,
    stockQuantity,
    availabilityMode,
    inStock,
    imagesJson,
    metalsJson,
    sizesJson,
    description,
    detailsJson,
    new Date().toISOString(),
    id
  );

  const updated = rowToProduct(db.prepare("SELECT * FROM products WHERE id = ?").get(id));
  return res.json({ success: true, product: updated });
});

// DELETE /api/products/:id (Admin Only)
router.delete("/products/:id", requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = getDb();
  const result = db.prepare("DELETE FROM products WHERE id = ?").run(id);
  if (result.changes === 0) {
    return res.status(404).json({ success: false, error: "Product not found." });
  }
  return res.json({ success: true });
});

// POST /api/products/:id/duplicate (Admin Only)
router.post("/products/:id/duplicate", requireAdmin, (req, res) => {
  const id = String(req.params.id);
  const db = getDb();
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!existing) {
    return res.status(404).json({ success: false, error: "Product not found." });
  }

  const clonedId = generateId("aura");
  const clonedStock = Math.max(1, existing.stock_quantity || 5);
  const inStock = computeProductAvailability({
    stockQuantity: clonedStock,
    availabilityMode: existing.availability_mode,
  })
    ? 1
    : 0;

  db.prepare(`
    INSERT INTO products (
      id, name, category, price, original_price, rating, reviews_count,
      badge, stock_quantity, availability_mode, in_stock, is_featured,
      images_json, metals_json, sizes_json, description, details_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    clonedId,
    `${existing.name} (Copy)`,
    existing.category,
    existing.price,
    existing.original_price,
    existing.rating,
    0,
    existing.badge,
    clonedStock,
    existing.availability_mode,
    inStock,
    existing.is_featured,
    existing.images_json,
    existing.metals_json,
    existing.sizes_json,
    existing.description,
    existing.details_json,
    new Date().toISOString()
  );

  const created = rowToProduct(db.prepare("SELECT * FROM products WHERE id = ?").get(clonedId));
  return res.status(201).json({ success: true, product: created });
});

// POST /api/products/reset (Admin Only)
router.post("/products/reset", requireAdmin, (req, res) => {
  const db = getDb();
  db.exec("DELETE FROM products;");
  seedDefaultProducts(db);
  const rows = db.prepare("SELECT * FROM products ORDER BY rowid ASC").all();
  return res.json({ success: true, products: rows.map(rowToProduct) });
});

export default router;
