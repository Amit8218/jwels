import http from "node:http";
import assert from "node:assert/strict";
import { createApp } from "./server/index.js";

console.log("=================================================================");
console.log("✦ AURA ATELIER — END-TO-END BACKEND & SECURITY INTEGRATION TESTS ✦");
console.log("=================================================================\n");

let passed = 0;
let total = 0;

async function check(name, fn) {
  total++;
  try {
    await fn();
    console.log(`  ✓ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name} -> ${err.message}`);
    process.exitCode = 1;
  }
}

const { app } = createApp({ dbPath: ":memory:" });
const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const BASE = `http://127.0.0.1:${port}`;

async function apiCall(path, { method = "GET", body, cookie = "" } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get("set-cookie");
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, setCookie, json };
}

function extractSessionCookie(setCookieHeader) {
  if (!setCookieHeader) return "";
  return setCookieHeader.split(";")[0];
}

try {
  // 1. Security headers & health check
  await check("Health check returns 200 OK with strict security headers", async () => {
    const res = await apiCall("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.json.ok, true);
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.ok(res.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"));
  });

  // 2. Public catalog
  await check("Public GET /api/products returns seeded catalog", async () => {
    const res = await apiCall("/api/products");
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json.products) && res.json.products.length >= 12);
  });

  // 3. Unauthenticated admin blocking
  await check("Unauthenticated calls to admin endpoints strictly return 401", async () => {
    const r1 = await apiCall("/api/products", { method: "POST", body: { name: "Hack" } });
    const r2 = await apiCall("/api/admin/staff");
    const r3 = await apiCall("/api/uploads", { method: "POST", body: { dataUrl: "x" } });
    assert.equal(r1.status, 401);
    assert.equal(r2.status, 401);
    assert.equal(r3.status, 401);
  });

  // 4. Customer signup + reserved email hijack block
  let customerCookie = "";
  await check("Signup blocks Super Admin email hijack (409 Conflict)", async () => {
    const res = await apiCall("/api/auth/signup", {
      method: "POST",
      body: { name: "Hacker", email: "aj9858575@gmail.com", password: "password123" },
    });
    assert.equal(res.status, 409);
  });

  await check("Customer signup issues HttpOnly cookie and strictly assigns customer role", async () => {
    const res = await apiCall("/api/auth/signup", {
      method: "POST",
      body: { name: "Riya Verma", email: "riya.verma@example.com", password: "StrongPass#1" },
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.isAdmin, false);
    assert.equal(res.json.user.role, "customer");
    assert.ok(res.setCookie?.includes("HttpOnly"));
    customerCookie = extractSessionCookie(res.setCookie);
  });

  await check("Customer cookie is strictly blocked (403 Forbidden) from admin endpoints", async () => {
    const r1 = await apiCall("/api/products", {
      method: "POST",
      cookie: customerCookie,
      body: { name: "Unauthorized Piece", price: 100 },
    });
    const r2 = await apiCall("/api/admin/staff", {
      method: "POST",
      cookie: customerCookie,
      body: { email: "evil@x.com", passcode: "123456" },
    });
    assert.equal(r1.status, 403);
    assert.equal(r2.status, 403);
  });

  // 5. Cookie tampering detection
  await check("Tampered session cookie signature is rejected by server", async () => {
    const tampered = customerCookie.slice(0, -4) + "AAAA";
    const res = await apiCall("/api/auth/me", { cookie: tampered });
    assert.equal(res.status, 200);
    assert.equal(res.json.user, null);
    assert.equal(res.json.isAdmin, false);
  });

  // 6. Super Admin login & staff delegation + immediate revocation
  let adminCookie = "";
  await check("Super Admin wrong password fails with 401", async () => {
    const res = await apiCall("/api/auth/login", {
      method: "POST",
      body: { email: "aj9858575@gmail.com", password: "wrongpassword" },
    });
    assert.equal(res.status, 401);
  });

  await check("Super Admin authenticates and receives valid HttpOnly admin cookie", async () => {
    const res = await apiCall("/api/auth/login", {
      method: "POST",
      body: { email: "aj9858575@gmail.com", password: process.env.SUPER_ADMIN_PASSWORD || "123456" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.isAdmin, true);
    adminCookie = extractSessionCookie(res.setCookie);
  });

  let staffCookie = "";
  await check("Super Admin authorizes staff with passcode; wrong passcode login fails", async () => {
    const addRes = await apiCall("/api/admin/staff", {
      method: "POST",
      cookie: adminCookie,
      body: { email: "rahul@kongotech.com", passcode: "RahulStaff#2026" },
    });
    assert.equal(addRes.status, 201);

    const badLogin = await apiCall("/api/auth/login", {
      method: "POST",
      body: { email: "rahul@kongotech.com", password: "aaaa" },
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await apiCall("/api/auth/login", {
      method: "POST",
      body: { email: "rahul@kongotech.com", password: "RahulStaff#2026" },
    });
    assert.equal(goodLogin.status, 200);
    assert.equal(goodLogin.json.isAdmin, true);
    staffCookie = extractSessionCookie(goodLogin.setCookie);
  });

  await check("Revoking staff immediately invalidates their existing admin privileges on next request", async () => {
    const revRes = await apiCall("/api/admin/staff/rahul%40kongotech.com", {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(revRes.status, 200);

    const checkPriv = await apiCall("/api/admin/staff", { cookie: staffCookie });
    assert.equal(checkPriv.status, 403);
  });

  await check("Super Admin cannot be removed even by Admin", async () => {
    const res = await apiCall("/api/admin/staff/aj9858575%40gmail.com", {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(res.status, 403);
  });

  // 7. Secure Photo Upload Verification (Magic-Byte Inspection)
  await check("Upload rejects SVG and spoofed fake-PNG containing HTML/JS", async () => {
    const svgRes = await apiCall("/api/uploads", {
      method: "POST",
      cookie: adminCookie,
      body: { dataUrl: "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+" },
    });
    assert.equal(svgRes.status, 400);

    const fakePng = Buffer.from("<script>alert(1)</script>").toString("base64");
    const spoofRes = await apiCall("/api/uploads", {
      method: "POST",
      cookie: adminCookie,
      body: { dataUrl: `data:image/png;base64,${fakePng}` },
    });
    assert.equal(spoofRes.status, 400);
  });

  await check("Upload accepts genuine PNG binary and returns /uploads/<uuid>.png", async () => {
    const valid1x1PngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const res = await apiCall("/api/uploads", {
      method: "POST",
      cookie: adminCookie,
      body: { dataUrl: `data:image/png;base64,${valid1x1PngBase64}` },
    });
    assert.equal(res.status, 201);
    assert.match(res.json.url, /^\/uploads\/[a-f0-9-]+\.png$/);
  });

  // 8. Admin Product CRUD + XSS sanitization + Atomic Checkout + Payment Replay Guard
  let createdProductId = "";
  await check("Admin creates product with XSS payload -> sanitized cleanly in DB", async () => {
    const res = await apiCall("/api/products", {
      method: "POST",
      cookie: adminCookie,
      body: {
        name: "<script>alert(1)</script>Royal Solitaire",
        category: "rings",
        price: 5000,
        stockQuantity: 2,
        availabilityMode: "auto",
      },
    });
    assert.equal(res.status, 201);
    assert.ok(!res.json.product.name.includes("<script>"));
    createdProductId = res.json.product.id;
  });

  await check("Checkout computes authoritative server totals, rejects oversell, and blocks payment replay", async () => {
    const intentRes = await apiCall("/api/payments/create-intent", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        promoCode: "WELCOME10",
        purpose: "order",
      },
    });
    assert.equal(intentRes.status, 200);
    assert.equal(intentRes.json.amount, 4500);

    const unverifiedOrder = await apiCall("/api/orders", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        promoCode: "WELCOME10",
        paymentMethod: "upi",
        paymentIntentId: intentRes.json.intentId,
        customer: { name: "Riya", email: "riya.verma@example.com", phone: "9800000000", shippingAddress: "Mumbai 400001" },
      },
    });
    assert.equal(unverifiedOrder.status, 400);

    const verifyRes = await apiCall("/api/payments/verify", {
      method: "POST",
      cookie: customerCookie,
      body: { intentId: intentRes.json.intentId },
    });
    assert.equal(verifyRes.status, 200);

    const okOrder = await apiCall("/api/orders", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        promoCode: "WELCOME10",
        paymentMethod: "upi",
        paymentIntentId: intentRes.json.intentId,
        paymentId: verifyRes.json.verifiedPaymentId,
        customer: { name: "Riya", email: "riya.verma@example.com", phone: "9800000000", shippingAddress: "Mumbai 400001" },
      },
    });
    assert.equal(okOrder.status, 201);
    assert.equal(okOrder.json.order.total, 4500);

    const replayOrder = await apiCall("/api/orders", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        promoCode: "WELCOME10",
        paymentMethod: "upi",
        paymentIntentId: intentRes.json.intentId,
        customer: { name: "Riya", email: "riya.verma@example.com", phone: "9800000000", shippingAddress: "Mumbai 400001" },
      },
    });
    assert.equal(replayOrder.status, 400);

    const oversell = await apiCall("/api/orders", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 5 }],
        paymentMethod: "cod",
        customer: { name: "Riya", email: "riya.verma@example.com", phone: "9800000000", shippingAddress: "Mumbai 400001" },
      },
    });
    assert.equal(oversell.status, 409);
  });

  await check("Force Sold Out blocks ready-stock order (409) and allows authenticated 50% Bespoke Request (201)", async () => {
    const forceRes = await apiCall(`/api/products/${createdProductId}`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { availabilityMode: "force_sold_out" },
    });
    assert.equal(forceRes.status, 200);
    assert.equal(forceRes.json.product.inStock, false);

    const blocked = await apiCall("/api/orders", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        paymentMethod: "cod",
        customer: { name: "Riya", email: "riya.verma@example.com", phone: "9800000000", shippingAddress: "Mumbai 400001" },
      },
    });
    assert.equal(blocked.status, 409);

    const depIntent = await apiCall("/api/payments/create-intent", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        purpose: "bespoke_deposit",
      },
    });
    assert.equal(depIntent.status, 200);
    assert.equal(depIntent.json.amount, 2500);

    await apiCall("/api/payments/verify", {
      method: "POST",
      cookie: customerCookie,
      body: { intentId: depIntent.json.intentId },
    });

    const reqRes = await apiCall("/api/requests", {
      method: "POST",
      cookie: customerCookie,
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        paymentIntentId: depIntent.json.intentId,
        customer: { name: "Riya", email: "riya.verma@example.com", phone: "9800000000", shippingAddress: "Mumbai 400001" },
      },
    });
    assert.equal(reqRes.status, 201);
    assert.equal(reqRes.json.request.advancePaid, 2500);
    assert.equal(reqRes.json.request.balanceDue, 2500);
  });

  // 9. QA Regressions: invalid stockDelta, guest COD, Demo Patron, addresses, newsletter, static 404
  await check("QA: Non-numeric stockDelta preserves existing stock instead of zeroing", async () => {
    const before = (await apiCall("/api/products")).json.products.find((p) => p.id === createdProductId);
    const prevStock = before.stockQuantity;
    const res = await apiCall(`/api/products/${createdProductId}`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { stockDelta: "abc" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.product.stockQuantity, prevStock);
  });

  await check("QA: Guest COD checkout succeeds without login cookie and computes shipping threshold", async () => {
    await apiCall(`/api/products/${createdProductId}`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { stockQuantity: 5, availabilityMode: "auto", price: 1500 },
    });
    const guestOrder = await apiCall("/api/orders", {
      method: "POST",
      body: {
        items: [{ id: createdProductId, quantity: 1 }],
        paymentMethod: "cod",
        customer: { name: "Guest Patron", email: "", phone: "9811111111", shippingAddress: "Pune 411001" },
      },
    });
    assert.equal(guestOrder.status, 201);
    assert.equal(guestOrder.json.order.shippingFee, 199);
    assert.equal(guestOrder.json.order.total, 1699);
  });

  await check("QA: Demo customer login returns customer role only, plus addresses CRUD & newsletter", async () => {
    const demoRes = await apiCall("/api/auth/demo", { method: "POST" });
    assert.equal(demoRes.status, 200);
    assert.equal(demoRes.json.isAdmin, false);
    assert.equal(demoRes.json.user.role, "customer");
    const demoCookie = extractSessionCookie(demoRes.setCookie);

    const addrAdd = await apiCall("/api/auth/addresses", {
      method: "POST",
      cookie: demoCookie,
      body: { tag: "Boutique", name: "Kiara", street: "100 Kala Ghoda", city: "Mumbai", state: "MH", pincode: "400001" },
    });
    assert.equal(addrAdd.status, 201);
    const addedAddr = addrAdd.json.user.addresses.find((a) => a.tag === "Boutique");
    assert.ok(addedAddr);

    const delAddr = await apiCall(`/api/auth/addresses/${addedAddr.id}`, {
      method: "DELETE",
      cookie: demoCookie,
    });
    assert.equal(delAddr.status, 200);

    const badNews = await apiCall("/api/newsletter", { method: "POST", body: { email: "bad-email" } });
    const okNews = await apiCall("/api/newsletter", { method: "POST", body: { email: "shopper@example.com" } });
    assert.equal(badNews.status, 400);
    assert.equal(okNews.status, 200);
    assert.equal(okNews.json.promoCode, "WELCOME10");
  });

  await check("QA: Missing upload file returns 404 JSON cleanly without crash", async () => {
    const res = await apiCall("/uploads/does-not-exist.png");
    assert.equal(res.status, 404);
  });

  // 10. Admin Database Dashboard API & Strict RBAC
  await check("Admin Dashboard: enforces 401 guest / 403 customer and hides password hashes", async () => {
    const guestDash = await apiCall("/api/admin/dashboard");
    assert.equal(guestDash.status, 401);

    const custDash = await apiCall("/api/admin/dashboard", { cookie: customerCookie });
    assert.equal(custDash.status, 403);

    const adminDash = await apiCall("/api/admin/dashboard", { cookie: adminCookie });
    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.json.success, true);
    assert.ok(adminDash.json.metrics.totalUsers >= 2);
    assert.ok(adminDash.json.orders.length >= 1);
    assert.ok(adminDash.json.customRequests.length >= 1);
    assert.ok(adminDash.json.subscribers.some((s) => s.email === "shopper@example.com"));

    for (const u of adminDash.json.users) {
      assert.equal(u.passwordHash, undefined);
      assert.equal(u.password_hash, undefined);
      assert.equal(u.salt, undefined);
    }
  });

  await check("Admin Dashboard: CRUD mutations require Admin RBAC and persist to SQLite", async () => {
    const dashBefore = await apiCall("/api/admin/dashboard", { cookie: adminCookie });
    const patron = dashBefore.json.users.find((u) => u.role === "customer");
    const order = dashBefore.json.orders[0];
    const reqItem = dashBefore.json.customRequests[0];
    assert.ok(patron && order && reqItem);

    // Non-admin blocked from all admin mutation routes
    const custUserPatch = await apiCall(`/api/admin/users/${patron.id}`, {
      method: "PATCH",
      cookie: customerCookie,
      body: { tier: "Atelier VIP Circle", auraPoints: 999 },
    });
    assert.equal(custUserPatch.status, 403);

    const custReqPatch = await apiCall(`/api/admin/requests/${reqItem.id}/status`, {
      method: "PATCH",
      cookie: customerCookie,
      body: { status: "Dispatched & Delivered", statusStep: 4 },
    });
    assert.equal(custReqPatch.status, 403);

    const custSubDel = await apiCall("/api/admin/newsletter/shopper%40example.com", {
      method: "DELETE",
      cookie: customerCookie,
    });
    assert.equal(custSubDel.status, 403);

    // Admin updates patron tier + Aura points
    const adminUserPatch = await apiCall(`/api/admin/users/${patron.id}`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { tier: "Atelier VIP Circle", auraPoints: 750 },
    });
    assert.equal(adminUserPatch.status, 200);
    assert.equal(adminUserPatch.json.tier, "Atelier VIP Circle");
    assert.equal(adminUserPatch.json.auraPoints, 750);

    // Admin updates order stage + tracking number
    const adminOrdPatch = await apiCall(`/api/orders/${order.id}/status`, {
      method: "PATCH",
      cookie: adminCookie,
      body: {
        status: "Out for Delivery",
        statusStep: 3,
        trackingNumber: "BLUEDART-TEST-991",
      },
    });
    assert.equal(adminOrdPatch.status, 200);

    // Admin updates bespoke 50% request stage
    const adminReqPatch = await apiCall(`/api/admin/requests/${reqItem.id}/status`, {
      method: "PATCH",
      cookie: adminCookie,
      body: { status: "Assay Complete — Balance Requested", statusStep: 3 },
    });
    assert.equal(adminReqPatch.status, 200);

    // Admin deletes newsletter subscriber
    const adminSubDel = await apiCall("/api/admin/newsletter/shopper%40example.com", {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(adminSubDel.status, 200);

    // Confirm all mutations persisted in SQLite
    const dashAfter = await apiCall("/api/admin/dashboard", { cookie: adminCookie });
    const updatedPatron = dashAfter.json.users.find((u) => u.id === patron.id);
    const updatedOrd = dashAfter.json.orders.find((o) => o.id === order.id);
    const updatedReq = dashAfter.json.customRequests.find((r) => r.id === reqItem.id);

    assert.equal(updatedPatron.tier, "Atelier VIP Circle");
    assert.equal(updatedPatron.auraPoints, 750);
    assert.equal(updatedOrd.status, "Out for Delivery");
    assert.equal(updatedOrd.statusStep, 3);
    assert.equal(updatedOrd.trackingNumber, "BLUEDART-TEST-991");
    assert.equal(updatedReq.status, "Assay Complete — Balance Requested");
    assert.equal(updatedReq.statusStep, 3);
    assert.equal(
      dashAfter.json.subscribers.some((s) => s.email === "shopper@example.com"),
      false
    );
  });

  // 11. Verified Buyer Product Reviews & Admin Moderation Control
  await check("Product Reviews: verified purchase enforcement, 5-star calc & Admin delete RBAC", async () => {
    // 1. Unauthenticated submit rejected
    const unauth = await apiCall("/api/reviews", {
      method: "POST",
      body: { orderId: "AUR-1", productId: createdProductId, rating: 5, comment: "Nice" },
    });
    assert.equal(unauth.status, 401);

    // Grab customer's real order from /api/auth/me
    const me = await apiCall("/api/auth/me", { cookie: customerCookie });
    const myOrder = me.json.user.orders[0];
    assert.ok(myOrder && myOrder.items.length >= 1);
    const boughtProductId = myOrder.items[0].id;

    // 2. Out-of-range rating rejected (400)
    const badRating = await apiCall("/api/reviews", {
      method: "POST",
      cookie: customerCookie,
      body: { orderId: myOrder.id, productId: boughtProductId, rating: 6, comment: "Great" },
    });
    assert.equal(badRating.status, 400);

    // 3. Reviewing an unpurchased product blocked (403 Forbidden)
    const unbought = await apiCall("/api/reviews", {
      method: "POST",
      cookie: customerCookie,
      body: { orderId: myOrder.id, productId: "not-in-order-id", rating: 5, comment: "Fake" },
    });
    assert.equal(unbought.status, 403);

    // 4. Verified buyer submits 5-star review from their Order
    const revCreate = await apiCall("/api/reviews", {
      method: "POST",
      cookie: customerCookie,
      body: {
        orderId: myOrder.id,
        productId: boughtProductId,
        rating: 4,
        title: "Gorgeous Everyday Piece",
        comment: "Looks very refined in natural daylight.",
      },
    });
    assert.equal(revCreate.status, 201);
    assert.equal(revCreate.json.productRating, 4);
    assert.equal(revCreate.json.productReviewsCount, 1);
    const createdRevId = revCreate.json.review.id;

    // 5. Public GET product reviews returns it
    const pubRevs = await apiCall(`/api/products/${encodeURIComponent(boughtProductId)}/reviews`);
    assert.equal(pubRevs.status, 200);
    assert.equal(pubRevs.json.count, 1);
    assert.equal(pubRevs.json.averageRating, 4);
    assert.equal(pubRevs.json.reviews[0].comment, "Looks very refined in natural daylight.");

    // 6. Buyer's GET /api/reviews/mine includes it
    const myRevs = await apiCall("/api/reviews/mine", { cookie: customerCookie });
    assert.equal(myRevs.status, 200);
    assert.ok(myRevs.json.reviews.some((r) => r.id === createdRevId));

    // 7. Customer cannot delete review (403 Forbidden)
    const custDel = await apiCall(`/api/admin/reviews/${encodeURIComponent(createdRevId)}`, {
      method: "DELETE",
      cookie: customerCookie,
    });
    assert.equal(custDel.status, 403);

    // 8. Admin Dashboard exposes review & Admin can delete it permanently
    const adminDash = await apiCall("/api/admin/dashboard", { cookie: adminCookie });
    assert.ok(adminDash.json.reviews.some((r) => r.id === createdRevId));

    const adminDel = await apiCall(`/api/admin/reviews/${encodeURIComponent(createdRevId)}`, {
      method: "DELETE",
      cookie: adminCookie,
    });
    assert.equal(adminDel.status, 200);
    assert.equal(adminDel.json.productReviewsCount, 0);

    const afterPubRevs = await apiCall(`/api/products/${encodeURIComponent(boughtProductId)}/reviews`);
    assert.equal(afterPubRevs.json.count, 0);
  });

  // 12. Brand Name & Store Logo Settings RBAC
  await check("Store Settings: enforces 401/403 RBAC, blocks bad URLs, and persists custom brand/logo", async () => {
    const initial = await apiCall("/api/settings");
    assert.equal(initial.status, 200);
    assert.equal(initial.json.settings.brandName, "GIRL\nwith PEARL");
    assert.equal(initial.json.settings.logoUrl, "/girl-with-pearl-logo.webp");

    const unauth = await apiCall("/api/admin/settings", {
      method: "PATCH",
      body: { brandName: "HackBrand" },
    });
    assert.equal(unauth.status, 401);

    const cust = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: customerCookie,
      body: { brandName: "HackBrand" },
    });
    assert.equal(cust.status, 403);

    const badLogo = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: { brandName: "Kongo Gems", logoUrl: "javascript:alert(1)" },
    });
    assert.equal(badLogo.status, 400);

    const emptyBrand = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: { brandName: "   " },
    });
    assert.equal(emptyBrand.status, 400);

    const updated = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: {
        brandName: "GIRLS\n     with\n PEARL",
        brandSubtitle: "Est. 2026 Fine Jewellery",
        logoUrl: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=200",
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.settings.brandName, "GIRLS\n     with\n PEARL");
    assert.equal(updated.json.settings.brandSubtitle, "Est. 2026 Fine Jewellery");

    const verifyGet = await apiCall("/api/settings");
    assert.equal(verifyGet.json.settings.brandName, "GIRLS\n     with\n PEARL");
    assert.equal(verifyGet.json.settings.brandSubtitle, "Est. 2026 Fine Jewellery");
    assert.equal(
      verifyGet.json.settings.logoUrl,
      "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=200"
    );

    const keepDefaultLogo = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: {
        brandName: "GIRL\nwith PEARL",
        brandSubtitle: "",
        logoUrl: "/girl-with-pearl-logo.webp",
      },
    });
    assert.equal(keepDefaultLogo.status, 200);
    assert.equal(keepDefaultLogo.json.settings.brandName, "GIRL\nwith PEARL");
    assert.equal(keepDefaultLogo.json.settings.logoUrl, "/girl-with-pearl-logo.webp");

    const clearedLogo = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: { logoUrl: "" },
    });
    assert.equal(clearedLogo.status, 200);
    assert.equal(clearedLogo.json.settings.logoUrl, "");

    const badWa = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: { whatsappNumber: "12345" },
    });
    assert.equal(badWa.status, 400);

    const savedWa = await apiCall("/api/admin/settings", {
      method: "PATCH",
      cookie: adminCookie,
      body: { whatsappNumber: "9876500001", contactName: "Store Owner Desk" },
    });
    assert.equal(savedWa.status, 200);
    assert.equal(savedWa.json.settings.whatsappNumber, "919876500001");
    assert.equal(savedWa.json.settings.contactName, "Store Owner Desk");
  });
} finally {
  server.close();
}

console.log("\n=================================================================");
console.log(`BACKEND INTEGRATION TESTS: ${total} | PASSED: ${passed} | FAILED: ${total - passed}`);
console.log("=================================================================");
if (passed !== total) {
  process.exit(1);
}
