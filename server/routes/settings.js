import express from "express";
import { getDb } from "../db.js";
import { requireAdmin } from "../middleware/security.js";
import { sanitizeBrandText, isValidImageUrl } from "../../src/utils/security.js";

const router = express.Router();

function isAllowedLogoUrl(url) {
  if (!url) return true;
  if (typeof url === "string" && /^\/uploads\/[a-zA-Z0-9._-]+$/.test(url.trim())) {
    return true;
  }
  return isValidImageUrl(url);
}

function rowToSettings(row) {
  if (!row) {
    return {
      brandName: "AURA",
      brandSubtitle: "ATELIER",
      logoUrl: "",
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    brandName: row.brand_name || "AURA",
    brandSubtitle: row.brand_subtitle ?? "",
    logoUrl: row.logo_url || "",
    updatedAt: row.updated_at,
  };
}

// GET /api/settings — Public storefront brand name & logo
router.get("/settings", (_req, res) => {
  const db = getDb();
  const row = db.prepare("SELECT * FROM store_settings WHERE id = 1").get();
  return res.json({
    success: true,
    settings: rowToSettings(row),
  });
});

// PATCH /api/admin/settings — Update brand name, subtitle & logo (Admin Only)
router.patch("/admin/settings", requireAdmin, (req, res) => {
  const db = getDb();
  const existing = rowToSettings(
    db.prepare("SELECT * FROM store_settings WHERE id = 1").get()
  );

  const body = req.body || {};
  const brandName =
    body.brandName !== undefined
      ? sanitizeBrandText(String(body.brandName), 120)
      : existing.brandName;

  if (!brandName || !brandName.trim()) {
    return res
      .status(400)
      .json({ success: false, error: "Brand name cannot be empty." });
  }

  const brandSubtitle =
    body.brandSubtitle !== undefined
      ? sanitizeBrandText(String(body.brandSubtitle), 120)
      : existing.brandSubtitle;

  let logoUrl = existing.logoUrl;
  if (body.logoUrl !== undefined) {
    const trimmed = String(body.logoUrl || "").trim();
    if (trimmed === "") {
      logoUrl = "";
    } else if (!isAllowedLogoUrl(trimmed)) {
      return res.status(400).json({
        success: false,
        error: "Invalid logo image URL. Use PNG/JPG/WEBP upload or HTTPS image URL.",
      });
    } else {
      logoUrl = trimmed;
    }
  }

  const updatedAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO store_settings (id, brand_name, brand_subtitle, logo_url, updated_at)
     VALUES (1, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       brand_name = excluded.brand_name,
       brand_subtitle = excluded.brand_subtitle,
       logo_url = excluded.logo_url,
       updated_at = excluded.updated_at`
  ).run(brandName, brandSubtitle, logoUrl, updatedAt);

  const saved = rowToSettings(
    db.prepare("SELECT * FROM store_settings WHERE id = 1").get()
  );

  return res.json({
    success: true,
    settings: saved,
  });
});

export default router;
