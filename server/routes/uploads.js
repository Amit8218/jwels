import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { UPLOADS_DIR } from "../config.js";
import { requireAdmin, createRateLimiter } from "../middleware/security.js";

const router = express.Router();

const uploadLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: "Upload rate limit exceeded. Please wait before uploading more photos.",
});

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

// Inspect binary magic bytes to verify genuine raster image (blocks spoofed SVG/HTML/EXE files)
function detectRasterImageExt(buf) {
  if (!buf || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }
  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return "gif";
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

// POST /api/uploads (Admin Only — secure raster image upload)
router.post("/uploads", requireAdmin, uploadLimiter, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || "");
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);

  if (!match) {
    return res.status(400).json({
      success: false,
      error: "Invalid image format. Only raster JPG, PNG, WEBP, or GIF images are allowed.",
    });
  }

  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0 || buffer.length > MAX_BYTES) {
    return res.status(400).json({
      success: false,
      error: "Uploaded file must be between 1 byte and 5 MB.",
    });
  }

  const verifiedExt = detectRasterImageExt(buffer);
  if (!verifiedExt) {
    return res.status(400).json({
      success: false,
      error: "File content failed binary image signature verification.",
    });
  }

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const safeFilename = `${crypto.randomUUID()}.${verifiedExt}`;
  const destPath = path.join(UPLOADS_DIR, safeFilename);

  fs.writeFileSync(destPath, buffer);
  return res.status(201).json({
    success: true,
    url: `/uploads/${safeFilename}`,
  });
});

export default router;
