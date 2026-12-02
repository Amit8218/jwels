import { CLIENT_ORIGIN, IS_PROD } from "../config.js";
import { verifySessionToken } from "../crypto.js";
import { getDb } from "../db.js";

export const SESSION_COOKIE_NAME = "aura_session";

// Parse Cookie header safely
export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return cookies;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

export function setSessionCookie(res, token) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${7 * 24 * 60 * 60}`,
  ];
  if (IS_PROD) {
    parts.push("Secure");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(res) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (IS_PROD) {
    parts.push("Secure");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

// Security Headers Middleware
export function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data:; connect-src 'self' https://api.razorpay.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
  );
  if (IS_PROD) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
}

// Strict Origin/CORS Middleware
export function corsMiddleware(req, res, next) {
  const origin = req.headers.origin;
  const allowedOrigins = new Set(
    CLIENT_ORIGIN.split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  if (!IS_PROD) {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://localhost:5173");
    allowedOrigins.add("http://localhost:4173");
    allowedOrigins.add("http://localhost:5000");
  }

  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Requested-With");
    res.setHeader("Vary", "Origin");
  }

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  next();
}

// In-memory sliding-window Rate Limiter
export function createRateLimiter({
  windowMs = 60_000,
  max = 60,
  message = "Too many requests. Please slow down.",
} = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = hits.get(key);

    if (!record || record.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfter = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(Math.max(1, retryAfter)));
      return res.status(429).json({ success: false, error: message });
    }

    record.count += 1;
    if (hits.size > 5000) {
      for (const [k, rec] of hits.entries()) {
        if (rec.resetAt <= now) hits.delete(k);
      }
    }
    next();
  };
}

// Attach req.user from verified HttpOnly cookie & fresh DB lookup (so revoked admins lose access immediately)
export function attachAuthUser(req, _res, next) {
  req.user = null;
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return next();

  const payload = verifySessionToken(token);
  if (!payload?.userId) return next();

  const db = getDb();
  const user = db
    .prepare(
      "SELECT id, email, name, phone, instagram, role, tier, aura_points, is_super_admin FROM users WHERE id = ?"
    )
    .get(payload.userId);

  if (user) {
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      instagram: user.instagram,
      role: user.role,
      tier: user.tier,
      auraPoints: user.aura_points,
      isSuperAdmin: Boolean(user.is_super_admin),
    };
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: "Authentication required." });
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: "Authentication required." });
  }
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, error: "Forbidden: Administrator privileges required." });
  }
  next();
}
