/**
 * Security & Input Sanitization Utilities for AURA ATELIER
 * Defends against XSS, injection, malicious SVG/data URLs, and state tampering.
 */

// Pure-JS synchronous SHA-256 implementation for client-side credential verification
// Ensures plaintext passwords are never stored in source code, bundles, or localStorage.
export function sha256Hex(ascii) {
  const input = String(ascii ?? "");
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const lengthProperty = "length";
  let i, j;
  let result = "";

  const words = [];
  const asciiBitLength = input[lengthProperty] * 8;

  const hash = [];
  const k = [];
  let primeCounter = 0;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let padded = input + "\x80";
  while ((padded[lengthProperty] % 64) - 56) padded += "\x00";
  for (i = 0; i < padded[lengthProperty]; i++) {
    j = padded.charCodeAt(i);
    if (j >> 8) j = j & 0xff; // normalize UTF-16 code units safely
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words[lengthProperty]] = (asciiBitLength / maxWord) | 0;
  words[words[lengthProperty]] = asciiBitLength;

  for (j = 0; j < words[lengthProperty]; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

// Generate cryptographically random alphanumeric/numeric IDs when Web Crypto is available
export function generateSecureRandomDigits(length = 6) {
  const digits = [];
  if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(length);
    globalThis.crypto.getRandomValues(arr);
    for (let i = 0; i < length; i++) {
      digits.push(arr[i] % 10);
    }
  } else {
    for (let i = 0; i < length; i++) {
      digits.push(Math.floor(Math.random() * 10));
    }
  }
  // Ensure first digit is 1-9 for fixed-length IDs
  if (digits[0] === 0) digits[0] = 1 + (digits[length - 1] % 9);
  return digits.join("");
}

// Strip all HTML tags (iteratively to block nested tags), dangerous protocols, and event handlers
export function sanitizeText(input, maxLength = 2000) {
  if (typeof input !== "string") return "";
  let clean = input.slice(0, maxLength);

  // Iteratively remove HTML/XML tags to prevent nested bypasses like <scr<script>ipt>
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

// Sanitize customizable brand text while preserving exact casing, newlines, and leading spaces
export function sanitizeBrandText(input, maxLength = 120) {
  if (typeof input !== "string") return "";
  let clean = input.replace(/\r\n?/g, "\n").slice(0, maxLength);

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
    .replace(/^\n+|\n+$/g, "")
    .replace(/[ \t]+$/g, "");
}

// Collapse newlines and multiple spaces into single spaces for inline titles and messages
export function formatInlineBrandText(input, fallback = "") {
  if (typeof input !== "string") return fallback;
  const collapsed = input.replace(/\s+/g, " ").trim();
  return collapsed || fallback;
}

export const DEFAULT_STORE_SETTINGS = {
  brandName: "GIRL\nwith PEARL",
  brandSubtitle: "",
  logoUrl: "/girl-with-pearl-logo.webp",
  whatsappNumber: "",
  contactName: "",
};

export function normalizeWhatsAppNumber(input) {
  if (input === undefined || input === null) return "";
  const digits = String(input).replace(/\D/g, "");
  if (!digits) return "";
  // Auto-prefix India country code 91 for standard 10-digit mobile numbers
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(whatsappNumberOrSettings, message = "") {
  const rawNum =
    typeof whatsappNumberOrSettings === "object" && whatsappNumberOrSettings !== null
      ? whatsappNumberOrSettings.whatsappNumber
      : whatsappNumberOrSettings;
  const digits = normalizeWhatsAppNumber(rawNum);
  const encoded = encodeURIComponent(message || "");
  return digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function resolveStoreBrand(storeSettings) {
  const rawBrandName = storeSettings?.brandName || DEFAULT_STORE_SETTINGS.brandName;
  const rawSubtitle = storeSettings?.brandSubtitle ?? DEFAULT_STORE_SETTINGS.brandSubtitle;
  const logoUrl = storeSettings?.logoUrl ?? DEFAULT_STORE_SETTINGS.logoUrl;
  const brandName = formatInlineBrandText(rawBrandName, DEFAULT_STORE_SETTINGS.brandName);
  const brandSubtitle = formatInlineBrandText(rawSubtitle);
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");
  const whatsappNumber = normalizeWhatsAppNumber(storeSettings?.whatsappNumber || "");
  const contactName = formatInlineBrandText(storeSettings?.contactName || "");
  const recipientName = contactName || fullBrand;
  return {
    rawBrandName,
    rawSubtitle,
    logoUrl,
    brandName,
    brandSubtitle,
    fullBrand,
    whatsappNumber,
    contactName,
    recipientName,
  };
}

// Strict raster-only image MIME types (SVG excluded intentionally to prevent Stored XSS)
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
];

// Max file size: 5 MB
export const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;

// Validate uploaded image file
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: "No file selected." };
  }

  const fileType = (file.type || "").toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.includes(fileType)) {
    return {
      valid: false,
      error: `Invalid or unsafe file format "${file.type || "unknown"}". Allowed formats: JPG, PNG, WEBP, GIF.`,
    };
  }

  if (typeof file.size !== "number" || file.size <= 0 || file.size > MAX_IMAGE_FILE_SIZE) {
    const sizeInMb = typeof file.size === "number" ? (file.size / (1024 * 1024)).toFixed(1) : "0";
    return {
      valid: false,
      error: `File size invalid (${sizeInMb} MB). Maximum allowed size is 5 MB.`,
    };
  }

  return { valid: true };
}

// Validate image URL (http/https parsed via URL API, or safe raster base64 image data URI)
export function isValidImageUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 7 * 1024 * 1024) return false;

  // Reject control characters
  if (/[\x00-\x1F\x7F]/.test(trimmed)) return false;

  // Allow server-hosted raster uploads (/uploads/<uuid>.<ext>)
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return true;
  }

  // Allow safe raster image base64 data URIs only (explicitly excludes SVG)
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }

  // Validate HTTP(S) URLs strictly
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    if (!parsed.hostname) return false;
    if (/javascript:|vbscript:|data:text\/html/i.test(trimmed)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Validate email format
export function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  return trimmed.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(trimmed);
}

// Validate and sanitize numeric price
export function sanitizePrice(price) {
  const num = Number(price);
  if (isNaN(num) || !isFinite(num) || num < 0) {
    return 0;
  }
  return Math.min(100000000, Math.round(num));
}

// Validate and sanitize stock quantity
export function sanitizeStock(stock) {
  const num = parseInt(stock, 10);
  if (isNaN(num) || !isFinite(num) || num < 0) {
    return 0;
  }
  return Math.min(1000000, num);
}

// Validate and clamp cart item quantity
export function sanitizeCartQuantity(qty) {
  const num = parseInt(qty, 10);
  if (isNaN(num) || !isFinite(num) || num < 1) {
    return 1;
  }
  return Math.min(50, num);
}
