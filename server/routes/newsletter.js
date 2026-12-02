import express from "express";
import { getDb } from "../db.js";
import { sanitizeText, isValidEmail } from "../../src/utils/security.js";
import { createRateLimiter } from "../middleware/security.js";

const router = express.Router();

const newsletterLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: "Too many subscription requests.",
});

router.post("/newsletter", newsletterLimiter, (req, res) => {
  const email = sanitizeText(String(req.body?.email || ""), 254).toLowerCase();
  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, error: "Please enter a valid email address." });
  }

  const db = getDb();
  db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email, subscribed_at) VALUES (?, ?)").run(
    email,
    new Date().toISOString()
  );

  return res.json({
    success: true,
    promoCode: "WELCOME10",
  });
});

export default router;
