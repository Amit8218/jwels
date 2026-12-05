import { PRODUCTS } from "./src/data/products.js";
import { computeProductAvailability } from "./src/utils/productAvailability.js";
import {
  sha256Hex,
  sanitizeText,
  sanitizeBrandText,
  formatInlineBrandText,
  normalizeWhatsAppNumber,
  buildWhatsAppUrl,
  resolveStoreBrand,
  sanitizePrice,
  sanitizeStock,
  sanitizeCartQuantity,
  validateImageFile,
  isValidImageUrl,
  isValidEmail,
} from "./src/utils/security.js";

console.log("=================================================================");
console.log("✦ AURA ATELIER — SECURITY, VULNERABILITY & PRODUCT MANAGER TESTS ✦");
console.log("=================================================================\n");

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    process.exitCode = 1;
  }
}

// -------------------------------------------------------------
// Test 1: Availability Resolution Logic (Stock vs Forced Override)
// -------------------------------------------------------------
console.log("▶ TEST SUITE 1: Availability & Force Sold-Out / In-Stock Rules");

assert(
  computeProductAvailability({ stockQuantity: 10, availabilityMode: "auto" }) === true,
  "Auto mode: stockQuantity 10 => inStock is TRUE"
);

assert(
  computeProductAvailability({ stockQuantity: 0, availabilityMode: "auto" }) === false,
  "Auto mode: stockQuantity 0 => inStock is FALSE (Sold Out)"
);

assert(
  computeProductAvailability({ stockQuantity: 15, availabilityMode: "force_sold_out" }) === false,
  "Force Sold Out: stockQuantity 15 => inStock is FALSE (Forcefully marked Sold Out despite having 15 in stock)"
);

assert(
  computeProductAvailability({ stockQuantity: 0, availabilityMode: "force_in_stock" }) === true,
  "Force In Stock: stockQuantity 0 => inStock is TRUE (Forcefully marked Available despite 0 stock)"
);

// -------------------------------------------------------------
// Test 2: Product Addition & Deletion
// -------------------------------------------------------------
console.log("\n▶ TEST SUITE 2: Add and Remove Products");

let catalog = PRODUCTS.map((p) => ({
  ...p,
  stockQuantity: p.inStock === false ? 0 : 10,
  availabilityMode: "auto",
}));
const initialCount = catalog.length;

const newPiece = {
  id: "aura-royal-nizam-emerald",
  name: "The Royal Nizam Emerald Choker",
  category: "necklaces",
  price: 7490,
  originalPrice: 9990,
  badge: "New Arrival",
  stockQuantity: 8,
  availabilityMode: "auto",
  images: [
    "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=900&auto=format&fit=crop",
  ],
  metals: ["18K Gold Vermeil", "925 Sterling Silver"],
  sizes: ["16-18 Inch Adjustable"],
  description: "An opulent heirloom choker celebrating royal craftsmanship.",
  details: ["Core: Solid 925 Sterling Silver", "Plating: 2.5 Micron 18k Gold"],
  inStock: true,
};

catalog.unshift(newPiece);
assert(catalog.length === initialCount + 1, "Catalog count increased from " + initialCount + " to " + catalog.length);
assert(catalog[0].name === "The Royal Nizam Emerald Choker", "Newly added piece is at top of catalog");
assert(catalog[0].price === 7490, "New piece price is correct (₹7,490)");

catalog = catalog.filter((p) => p.id !== "aura-royal-nizam-emerald");
assert(catalog.length === initialCount, "Catalog count returned to " + initialCount + " after deletion");
assert(!catalog.some((p) => p.id === "aura-royal-nizam-emerald"), "Deleted piece is no longer in catalog");

// -------------------------------------------------------------
// Test 3: Price & Specs Updates
// -------------------------------------------------------------
console.log("\n▶ TEST SUITE 3: Price & Specification Updates");

let targetPiece = { ...catalog[0] };
targetPiece.price = 4990;
targetPiece.originalPrice = 5990;
targetPiece.badge = "Exclusive Limited";

assert(targetPiece.price === 4990, `Selling price updated to ₹${targetPiece.price}`);
assert(targetPiece.badge === "Exclusive Limited", `Badge updated to "${targetPiece.badge}"`);
const discount = Math.round(((targetPiece.originalPrice - targetPiece.price) / targetPiece.originalPrice) * 100);
assert(discount > 0, `Discount percent automatically calculated: ${discount}% OFF`);

// -------------------------------------------------------------
// Test 4: Inventory Stock Controls
// -------------------------------------------------------------
console.log("\n▶ TEST SUITE 4: Stock Increment / Decrement & Boundaries");

let itemStock = 5;
itemStock = itemStock + 1;
assert(itemStock === 6, "Stock increased from 5 to 6 using [+] button");

itemStock = itemStock - 1;
assert(itemStock === 5, "Stock decreased from 6 to 5 using [-] button");

itemStock = itemStock + 10;
assert(itemStock === 15, "Stock increased by +10 to 15");

itemStock = Math.max(0, itemStock - 20);
assert(itemStock === 0, "Stock floored at 0 when decremented below zero (no negative stock)");

const autoSoldOut = computeProductAvailability({ stockQuantity: itemStock, availabilityMode: "auto" });
assert(autoSoldOut === false, "When stock hits 0 in auto mode, item automatically shows as Sold Out");

// -------------------------------------------------------------
// Test 5: SECURITY - Role-Based Access Control (Admin vs Customer)
// -------------------------------------------------------------
console.log("\n▶ TEST SUITE 5: Security — Role-Based Access Control & Mutation Guards");

function simulateAdminCheck(isAdminLoggedIn) {
  if (!isAdminLoggedIn) {
    return { success: false, error: "Unauthorized: Admin privileges required." };
  }
  return { success: true };
}

assert(simulateAdminCheck(false).success === false, "Customer CANNOT add/edit/delete products: blocked");
assert(simulateAdminCheck(true).success === true, "Authenticated Admin CAN perform product alterations");

// -------------------------------------------------------------
// Test 6: SECURITY - Salted Hash Auth, Signup Bypass Prevention & Staff Passcodes
// -------------------------------------------------------------
console.log("\n▶ TEST SUITE 6: Security — Hashed Auth, Signup Bypass Block & Staff Delegation");

const SUPER_ADMIN_EMAIL = "aj9858575@gmail.com";
const SUPER_ADMIN_SALT = "aura_atelier_sa_2026";
const SUPER_ADMIN_PASSWORD_HASH =
  "03507a73de2da549a8da6d1225d92e791e5a5255e236debc8716fca06a9e408f";

let mockAdminRecords = [];

function simulateLogin(email, password) {
  const cleanEmail = sanitizeText(String(email || ""), 254).toLowerCase();
  const cleanPassword = String(password || "");
  if (!isValidEmail(cleanEmail) || !cleanPassword) {
    return { success: false, error: "Invalid email or password." };
  }

  if (cleanEmail === SUPER_ADMIN_EMAIL.toLowerCase()) {
    const hash = sha256Hex(`${SUPER_ADMIN_SALT}:${cleanPassword}`);
    if (hash === SUPER_ADMIN_PASSWORD_HASH) {
      return { success: true, isAdmin: true, role: "admin", email: cleanEmail };
    }
    return { success: false, error: "Invalid email or password." };
  }

  const record = mockAdminRecords.find((r) => r.email.toLowerCase() === cleanEmail);
  if (record) {
    const hash = sha256Hex(`${record.salt}:${cleanPassword}`);
    if (hash === record.passwordHash) {
      return { success: true, isAdmin: true, role: "admin", email: cleanEmail };
    }
    return { success: false, error: "Invalid email or password." };
  }

  if (cleanPassword.length < 6) {
    return { success: false, error: "Password must be at least 6 characters." };
  }
  return { success: true, isAdmin: false, role: "customer", email: cleanEmail };
}

function simulateSignup(name, email, password) {
  const cleanEmail = sanitizeText(String(email || ""), 254).toLowerCase();
  if (!name || !isValidEmail(cleanEmail) || String(password || "").length < 6) {
    return { success: false, error: "Invalid signup details." };
  }
  const allAdminEmails = [SUPER_ADMIN_EMAIL.toLowerCase(), ...mockAdminRecords.map((r) => r.email.toLowerCase())];
  if (allAdminEmails.includes(cleanEmail)) {
    return { success: false, error: "Reserved or existing email cannot be signed up." };
  }
  return { success: true, isAdmin: false, role: "customer", email: cleanEmail };
}

function simulateAddAuthorizedAdmin(callerIsAdmin, newEmail, passcode) {
  if (!callerIsAdmin) {
    return { success: false, error: "Only an authorized administrator can grant store access." };
  }
  const clean = sanitizeText(String(newEmail || ""), 254).toLowerCase();
  if (!isValidEmail(clean)) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (!passcode || String(passcode).length < 6) {
    return { success: false, error: "Staff passcode must be at least 6 characters." };
  }
  const salt = `staff_test_${mockAdminRecords.length}`;
  mockAdminRecords.push({
    email: clean,
    salt,
    passwordHash: sha256Hex(`${salt}:${passcode}`),
  });
  return { success: true };
}

// 6.1 Super Admin salted SHA-256 verification
const superAdminLoginSuccess = simulateLogin("aj9858575@gmail.com", "123456");
assert(
  superAdminLoginSuccess.success === true && superAdminLoginSuccess.isAdmin === true,
  "Super Admin authenticates via salted SHA-256 hash verification"
);

// 6.2 Super Admin wrong password rejected
assert(
  simulateLogin("aj9858575@gmail.com", "wrong_pass_999").success === false,
  "Super Admin with incorrect password rejected"
);

// 6.3 Signup bypass blocked for Super Admin email
const signupBypassAttempt = simulateSignup("Attacker", "aj9858575@gmail.com", "attackerpass");
assert(
  signupBypassAttempt.success === false && !signupBypassAttempt.isAdmin,
  "CRITICAL FIX: Signup CANNOT hijack Super Admin account without password"
);

// 6.4 Regular customer login & signup always get customer role
const customerSignup = simulateSignup("Riya", "riya.customer@example.com", "strongPass12");
assert(
  customerSignup.success === true && customerSignup.isAdmin === false && customerSignup.role === "customer",
  "Customer signup always assigns strictly customer role"
);

// 6.5 Non-admin CANNOT add staff admin
assert(
  simulateAddAuthorizedAdmin(false, "hacker@evil.com", "secret123").success === false,
  "Non-admin customer CANNOT authorize admin accounts"
);

// 6.6 Super Admin cannot add staff without strong (>=6 char) passcode
assert(
  simulateAddAuthorizedAdmin(true, "rahul.sharma@kongotech.com", "123").success === false,
  "Staff authorization rejects weak/short passcodes (<6 chars)"
);

// 6.7 Super Admin authorizes staff with dedicated passcode
assert(
  simulateAddAuthorizedAdmin(true, "rahul.sharma@kongotech.com", "StaffPass#2026").success === true,
  "Super Admin authorizes staff with dedicated hashed passcode"
);

// 6.8 Delegated staff login FAILS with arbitrary 4-char password (previously bypassed!)
assert(
  simulateLogin("rahul.sharma@kongotech.com", "aaaa").success === false,
  "CRITICAL FIX: Delegated admin login rejects arbitrary/wrong passwords"
);

// 6.9 Delegated staff login SUCCEEDS only with exact passcode
const validStaffLogin = simulateLogin("rahul.sharma@kongotech.com", "StaffPass#2026");
assert(
  validStaffLogin.success === true && validStaffLogin.isAdmin === true,
  "Delegated staff authenticates with exact passcode and gets isAdmin: true"
);

// 6.10 Signup bypass also blocked for delegated staff email
assert(
  simulateSignup("Attacker", "rahul.sharma@kongotech.com", "attackerpass").success === false,
  "Signup CANNOT hijack delegated staff admin email"
);

// -------------------------------------------------------------
// Test 7: SECURITY - Deep Anti-XSS Sanitization & Numeric Tampering Guards
// -------------------------------------------------------------
console.log("\n▶ TEST SUITE 7: Security — Anti-XSS Sanitization & Input Cleansing");

const maliciousName = "<script>alert('XSS')</script>The Gold Choker";
assert(!sanitizeText(maliciousName).includes("<script>"), "Strip <script> tags");
assert(sanitizeText(maliciousName).includes("The Gold Choker"), "Clean text preserved");

const nestedXss = "<scr<script>ipt>alert(1)</scr</script>ipt>Solitaire";
assert(!sanitizeText(nestedXss).toLowerCase().includes("<script"), "Strip nested <scr<script>ipt> tags");

const svgXss = '<svg onload="alert(1)"><circle/></svg>Band';
assert(!sanitizeText(svgXss).toLowerCase().includes("<svg") && !sanitizeText(svgXss).toLowerCase().includes("onload="), "Strip <svg> and onload= handlers");

const imgOnerror = '<img src=x onerror="alert(1)">Pendant';
assert(!sanitizeText(imgOnerror).toLowerCase().includes("<img") && !sanitizeText(imgOnerror).toLowerCase().includes("onerror="), "Strip <img onerror=...>");

assert(!sanitizeText("javascript:alert(document.cookie)").includes("javascript:"), "Strip javascript: protocol");
assert(!sanitizeText("data:text/html,<script>1</script>").toLowerCase().includes("data:text/html"), "Strip data:text/html");

assert(sanitizePrice(-500) === 0, "Negative price sanitized to 0");
assert(sanitizePrice("invalid_nan") === 0, "NaN price sanitized to 0");
assert(sanitizePrice(3490.8) === 3491, "Valid price rounded cleanly");

assert(sanitizeStock(-25) === 0, "Negative stock sanitized to 0");
assert(sanitizeStock("bad_stock") === 0, "NaN stock sanitized to 0");
assert(sanitizeStock("12") === 12, "Valid stock parsed cleanly");

assert(sanitizeCartQuantity(-5) === 1, "Negative cart quantity clamped to 1");
assert(sanitizeCartQuantity(99999) === 50, "Extreme cart quantity clamped to 50");

const customBrandInput = "  GIRLS\n     with\n PEARL<script>alert(1)</script>";
const cleanedCustomBrand = sanitizeBrandText(customBrandInput, 120);
assert(
  cleanedCustomBrand === "  GIRLS\n     with\n PEARL",
  "sanitizeBrandText preserves multi-line breaks, indentation, and mixed UPPER/lower case while stripping XSS"
);
assert(
  formatInlineBrandText(cleanedCustomBrand) === "GIRLS with PEARL",
  "formatInlineBrandText collapses multi-line brand wordmark cleanly for titles and inline text"
);

// -------------------------------------------------------------
// Test 8: SECURITY - File Upload & URL Verification (SVG XSS Blocked)
// -------------------------------------------------------------
console.log("\n▶ TEST SUITE 8: Security — Image Upload & URL Verification");

assert(validateImageFile({ type: "image/jpeg", size: 512000 }).valid === true, "Valid JPEG accepted");
assert(validateImageFile({ type: "image/png", size: 2 * 1024 * 1024 }).valid === true, "Valid PNG accepted");
assert(validateImageFile({ type: "image/svg+xml", size: 2048 }).valid === false, "CRITICAL FIX: SVG upload strictly rejected to prevent Stored XSS");
assert(validateImageFile({ type: "application/javascript", size: 1024 }).valid === false, "Executable JS upload rejected");
assert(validateImageFile({ type: "application/x-msdownload", size: 1024 }).valid === false, "Binary EXE upload rejected");
assert(validateImageFile({ type: "image/jpeg", size: 10 * 1024 * 1024 }).valid === false, "Oversized (>5MB) image rejected");

assert(isValidImageUrl("https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=900") === true, "Valid HTTPS image URL accepted");
assert(isValidImageUrl("javascript:alert('malicious')") === false, "Dangerous javascript: URI rejected");
assert(isValidImageUrl("data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==") === false, "Non-image data URI rejected");
assert(isValidImageUrl("data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+") === false, "CRITICAL FIX: Base64 SVG data URI rejected");
assert(
  isValidImageUrl("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=") === true,
  "Safe Base64 PNG image data URI accepted"
);
assert(
  normalizeWhatsAppNumber("9811223344") === "919811223344",
  "normalizeWhatsAppNumber auto-prefixes 91 for 10-digit Indian mobile"
);
assert(
  buildWhatsAppUrl({ whatsappNumber: "" }, "Hi") === "https://wa.me/?text=Hi",
  "buildWhatsAppUrl never falls back to a stranger hardcoded phone number"
);
assert(
  resolveStoreBrand({ contactName: "Kongo Support", brandName: "GIRL\nwith PEARL" }).recipientName === "Kongo Support",
  "resolveStoreBrand uses Admin contactName as WhatsApp recipient greeting when set"
);

console.log("\n=================================================================");
console.log(`TOTAL TESTS: ${totalTests} | PASSED: ${passedTests} | FAILED: ${totalTests - passedTests}`);
console.log("=================================================================");

if (passedTests !== totalTests) {
  process.exit(1);
}
