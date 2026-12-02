export const ALLOWED_CATEGORIES = ["necklaces", "rings", "earrings", "bracelets", "unisex"];
export const ALLOWED_AVAILABILITY_MODES = ["auto", "force_in_stock", "force_sold_out"];
export const FREE_SHIPPING_THRESHOLD = 2499;
export const STANDARD_SHIPPING_FEE = 199;

export const PROMO_CODES = {
  WELCOME10: 0.1,
  INSTA10: 0.1,
  AURA10: 0.1,
  VIP20: 0.2,
};

export function sanitizeText(input, maxLength = 2000) {
  if (typeof input !== "string") return "";
  let clean = input.slice(0, maxLength);
  let previous;
  do {
    previous = clean;
    clean = clean
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "")
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, "")
      .replace(/<[^>]*>/g, "");
  } while (clean !== previous);

  return clean
    .replace(/javascript\s*:/gi, "")
    .replace(/vbscript\s*:/gi, "")
    .replace(/data\s*:\s*text\/html/gi, "")
    .replace(/\bon[a-z]+\s*=/gi, "")
    .trim();
}

export function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  return trimmed.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(trimmed);
}

export function sanitizePrice(price) {
  const num = Number(price);
  if (isNaN(num) || !isFinite(num) || num < 0) return 0;
  return Math.min(100000000, Math.round(num));
}

export function sanitizeStock(stock) {
  const num = parseInt(stock, 10);
  if (isNaN(num) || !isFinite(num) || num < 0) return 0;
  return Math.min(1000000, num);
}

export function sanitizeQuantity(qty) {
  const num = parseInt(qty, 10);
  if (isNaN(num) || !isFinite(num) || num < 1) return 1;
  return Math.min(50, num);
}

export function isValidImageUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 7 * 1024 * 1024) return false;
  if (/[\x00-\x1F\x7F]/.test(trimmed)) return false;

  // Allow relative /uploads/... paths from server upload endpoint
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed) && !trimmed.includes("..")) {
    return true;
  }

  // Allow safe raster base64 data URIs (no SVG)
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (!parsed.hostname) return false;
    return true;
  } catch {
    return false;
  }
}

export function computeAvailability(stockQuantity, availabilityMode, fallbackInStock = true) {
  if (availabilityMode === "force_sold_out") return false;
  if (availabilityMode === "force_in_stock") return true;
  const qty = Number(stockQuantity);
  if (!isNaN(qty)) return qty > 0;
  return Boolean(fallbackInStock);
}

// Verify actual magic bytes of uploaded image buffer
export function detectImageExtensionFromBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;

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
  // GIF: GIF87a or GIF89a
  const header6 = buf.subarray(0, 6).toString("ascii");
  if (header6 === "GIF87a" || header6 === "GIF89a") {
    return "gif";
  }
  // WebP: RIFF....WEBP
  const riff = buf.subarray(0, 4).toString("ascii");
  const webp = buf.subarray(8, 12).toString("ascii");
  if (riff === "RIFF" && webp === "WEBP") {
    return "webp";
  }

  return null;
}
