import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, "..");

// Load .env manually without external dependency if present
function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

function normalizePort(raw) {
  if (raw === undefined || raw === null) return 5000;
  const trimmed = String(raw).trim();
  if (!trimmed) return 5000;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : trimmed;
}

export const NODE_ENV = process.env.NODE_ENV || "development";
export const IS_PROD = NODE_ENV === "production";
export const PORT = normalizePort(process.env.PORT);
export const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN ||
  process.env.RENDER_EXTERNAL_URL ||
  "http://localhost:3000";

export const SUPER_ADMIN_EMAIL = (process.env.SUPER_ADMIN_EMAIL || "aj9858575@gmail.com")
  .trim()
  .toLowerCase();
export const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || "123456";

export const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.randomBytes(32).toString("hex");

export const ALLOW_TEST_PAYMENTS =
  process.env.ALLOW_TEST_PAYMENTS !== undefined
    ? process.env.ALLOW_TEST_PAYMENTS === "true"
    : !IS_PROD;

export const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || "";
export const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "";
export const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || "";

export const DB_PATH = process.env.DB_PATH
  ? path.resolve(ROOT_DIR, process.env.DB_PATH)
  : path.join(ROOT_DIR, "server", "data", "aura.db");

export const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(ROOT_DIR, process.env.UPLOADS_DIR)
  : path.join(ROOT_DIR, "server", "uploads");

// Production safety checks
if (IS_PROD) {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || process.env.SESSION_SECRET.includes("replace_with")) {
    throw new Error(
      "[SECURITY FATAL] SESSION_SECRET must be set to a strong >=32-character random secret in production!"
    );
  }
  if (!process.env.SUPER_ADMIN_PASSWORD || process.env.SUPER_ADMIN_PASSWORD === "123456" || process.env.SUPER_ADMIN_PASSWORD.length < 10) {
    throw new Error(
      "[SECURITY FATAL] SUPER_ADMIN_PASSWORD must be changed from the weak default and be at least 10 characters in production!"
    );
  }
}
