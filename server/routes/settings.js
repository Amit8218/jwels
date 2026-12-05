import express from "express";
import { getDb } from "../db.js";
import { requireAdmin } from "../middleware/security.js";
import {
  DEFAULT_STORE_SETTINGS,
  sanitizeText,
  sanitizeBrandText,
  isValidImageUrl,
  normalizeWhatsAppNumber,
} from "../../src/utils/security.js";

const router = express.Router();

function isAllowedLogoUrl(url) {
  if (!url) return true;
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (trimmed === DEFAULT_STORE_SETTINGS.logoUrl) {
    return true;
  }
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return true;
  }
  return isValidImageUrl(url);
}

function rowToSettings(row) {
  if (!row) {
    return {
      brandName: DEFAULT_STORE_SETTINGS.brandName,
      brandSubtitle: DEFAULT_STORE_SETTINGS.brandSubtitle,
      logoUrl: DEFAULT_STORE_SETTINGS.logoUrl,
      whatsappNumber: DEFAULT_STORE_SETTINGS.whatsappNumber,
      contactName: DEFAULT_STORE_SETTINGS.contactName,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    brandName: row.brand_name || DEFAULT_STORE_SETTINGS.brandName,
    brandSubtitle: row.brand_subtitle ?? DEFAULT_STORE_SETTINGS.brandSubtitle,
    logoUrl: row.logo_url ?? DEFAULT_STORE_SETTINGS.logoUrl,
    whatsappNumber: row.whatsapp_number || "",
    contactName: row.contact_name || "",
    updatedAt: row.updated_at,
  };
}

// GET /api/settings — Public storefront brand name, logo & contact settings
router.get("/settings", (_req, res) => {
  const db = getDb();
  const row = db.prepare("SELECT * FROM store_settings WHERE id = 1").get();
  return res.json({
    success: true,
    settings: rowToSettings(row),
  });
});

// PATCH /api/admin/settings — Update brand name, subtitle, logo & WhatsApp contact (Admin Only)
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

  let whatsappNumber = existing.whatsappNumber;
  if (body.whatsappNumber !== undefined) {
    const normalizedWa = normalizeWhatsAppNumber(body.whatsappNumber);
    if (String(body.whatsappNumber).trim() !== "" && (normalizedWa.length < 10 || normalizedWa.length > 15)) {
      return res.status(400).json({
        success: false,
        error: "Please enter a valid WhatsApp number (10-digit mobile or country code + number).",
      });
    }
    whatsappNumber = normalizedWa;
  }

  const contactName =
    body.contactName !== undefined
      ? sanitizeText(String(body.contactName), 80)
      : existing.contactName;

  const updatedAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO store_settings (id, brand_name, brand_subtitle, logo_url, whatsapp_number, contact_name, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       brand_name = excluded.brand_name,
       brand_subtitle = excluded.brand_subtitle,
       logo_url = excluded.logo_url,
       whatsapp_number = excluded.whatsapp_number,
       contact_name = excluded.contact_name,
       updated_at = excluded.updated_at`
  ).run(brandName, brandSubtitle, logoUrl, whatsappNumber, contactName, updatedAt);

  const saved = rowToSettings(
    db.prepare("SELECT * FROM store_settings WHERE id = 1").get()
  );

  return res.json({
    success: true,
    settings: saved,
  });
});

export default router;
