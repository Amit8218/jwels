import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const tempUploads = fs.mkdtempSync(path.join(os.tmpdir(), "aura-uploads-test-"));
process.env.UPLOADS_DIR = tempUploads;

const { createApp } = await import("./server/index.js");

console.log("=================================================================");
console.log("✦ AURA ATELIER — END-TO-END BACKEND API & SECURITY TEST SUITE ✦");
console.log("=================================================================\n");

let passed = 0;
let total = 0;

async function test(name, fn) {
  total++;
  try {
    await fn();
    console.log(`  ✓ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}\n    -> ${err.message}`);
    process.exitCode = 1;
  }
}

// Helper for HTTP calls with persistent CookieJar per simulated user
function makeClient(baseUrl) {
  let cookieHeader = "";

  async function req(method, urlPath, body) {
    const headers = { "Content-Type": "application/json" };
    if (cookieHeader) headers["Cookie"] = cookieHeader;

    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const pair = setCookie.split(";")[0];
      if (pair.endsWith("=")) {
        cookieHeader = "";
      } else {
        cookieHeader = pair;
      }
    }

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    return { status: res.status, headers: res.headers, data };
  }

  return {
    get: (p) => req("GET", p),
    post: (p, b) => req("POST", p, b),
    patch: (p, b) => req("PATCH", p, b),
    del: (p) => req("DELETE", p),
    setCookieRaw: (c) => {
      cookieHeader = c;
    },
    getCookieRaw: () => cookieHeader,
  };
}

const { app } = createApp({ dbPath: ":memory:" });
const server = await new Promise((resolve) => {
  const s = app.listen(0, "127.0.0.1", () => resolve(s));
});

const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const guest = makeClient(baseUrl);
const customer = makeClient(baseUrl);
const admin = makeClient(baseUrl);
const staff = makeClient(baseUrl);

try {
  await test("Security headers present and X-Powered-By disabled", async () => {
    const res = await guest.get("/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.ok(res.headers.get("content-security-policy").includes("default-src 'self'"));
  });

  let sampleProductId = "";
  await test("Public catalog loads from SQLite database", async () => {
    const res = await guest.get("/api/products");
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.data.products) && res.data.products.length >= 12);
    sampleProductId = res.data.products[0].id;
  });

  await test("Guest cannot access Admin routes (401 Unauthorized)", async () => {
    const r1 = await guest.post("/api/products", { name: "Hacker Ring", price: 1 });
    const r2 = await guest.get("/api/admin/staff");
    const r3 = await guest.get("/api/orders/all");
    assert.equal(r1.status, 401);
    assert.equal(r2.status, 401);
    assert.equal(r3.status, 401);
  });

  await test("CRITICAL: Signup CANNOT hijack Super Admin email", async () => {
    const res = await customer.post("/api/auth/signup", {
      name: "Attacker",
      email: "aj9858575@gmail.com",
      password: "attackerPassword1",
    });
    assert.equal(res.status, 409);
    assert.equal(res.data.success, false);
  });

  await test("Customer signup gets strictly customer role and HttpOnly cookie", async () => {
    const res = await customer.post("/api/auth/signup", {
      name: "Meera Kapoor",
      email: "meera@example.com",
      phone: "+91 98111 22233",
      password: "MeeraPassword#99",
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.role, "customer");
    assert.equal(res.data.isAdmin, false);
    assert.equal(res.data.user.password_hash, undefined);
    assert.ok(customer.getCookieRaw().startsWith("aura_session="));
  });

  await test("Customer is strictly blocked from Admin mutations (403 Forbidden)", async () => {
    const r1 = await customer.post("/api/products", { name: "Fake Ring", price: 10 });
    const r2 = await customer.patch(`/api/products/${sampleProductId}`, { price: 1 });
    const r3 = await customer.del(`/api/products/${sampleProductId}`);
    const r4 = await customer.post("/api/admin/staff", { email: "evil@x.com", passcode: "secret123" });
    assert.equal(r1.status, 403);
    assert.equal(r2.status, 403);
    assert.equal(r3.status, 403);
    assert.equal(r4.status, 403);
  });

  await test("Tampered session cookie is rejected by HMAC verification", async () => {
    const forged = makeClient(baseUrl);
    forged.setCookieRaw(customer.getCookieRaw().slice(0, -3) + "XYZ");
    const res = await forged.get("/api/auth/me");
    assert.equal(res.status, 200);
    assert.equal(res.data.user, null);
  });

  await test("Super Admin fails with wrong password and succeeds with valid password", async () => {
    const failRes = await admin.post("/api/auth/login", {
      email: "aj9858575@gmail.com",
      password: "wrong_password",
    });
    assert.equal(failRes.status, 401);

    const okRes = await admin.post("/api/auth/login", {
      email: "aj9858575@gmail.com",
      password: "123456",
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.data.isAdmin, true);
    assert.equal(okRes.data.user.role, "admin");
  });

  await test("Admin delegates staff with hashed passcode; wrong password fails, exact succeeds", async () => {
    const addRes = await admin.post("/api/admin/staff", {
      email: "rahul@kongotech.com",
      passcode: "KongoManager#2026",
    });
    assert.equal(addRes.status, 201);

    const badLogin = await staff.post("/api/auth/login", {
      email: "rahul@kongotech.com",
      password: "aaaa",
    });
    assert.equal(badLogin.status, 401);

    const okLogin = await staff.post("/api/auth/login", {
      email: "rahul@kongotech.com",
      password: "KongoManager#2026",
    });
    assert.equal(okLogin.status, 200);
    assert.equal(okLogin.data.isAdmin, true);
  });

  await test("Revoked staff loses admin access IMMEDIATELY even with existing session cookie", async () => {
    const revokeRes = await admin.del("/api/admin/staff/rahul%40kongotech.com");
    assert.equal(revokeRes.status, 200);

    // Staff tries using old valid cookie immediately
    const tryEdit = await staff.patch(`/api/products/${sampleProductId}`, { price: 9999 });
    assert.equal(tryEdit.status, 403);
  });

  await test("Primary Super Admin cannot be revoked", async () => {
    const res = await admin.del("/api/admin/staff/aj9858575%40gmail.com");
    assert.equal(res.status, 403);
  });

  await test("Upload magic-byte verification blocks spoofed SVG/HTML disguised as PNG", async () => {
    const fakePng = "data:image/png;base64," + Buffer.from("<svg onload=alert(1)></svg>").toString("base64");
    const badRes = await admin.post("/api/uploads", { dataUrl: fakePng });
    assert.equal(badRes.status, 400);

    // Valid PNG magic bytes (89 50 4E 47 0D 0A 1A 0A + padding)
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const realPng = "data:image/png;base64," + pngBytes.toString("base64");
    const okRes = await admin.post("/api/uploads", { dataUrl: realPng });
    assert.equal(okRes.status, 201);
    assert.ok(okRes.data.url.startsWith("/uploads/") && okRes.data.url.endsWith(".png"));
  });

  await test("Admin product CRUD: create, stock update, price update, force sold out, delete", async () => {
    const createRes = await admin.post("/api/products", {
      name: "<script>alert(1)</script>Kongo Emerald Necklace",
      category: "necklaces",
      price: 5000,
      originalPrice: 6500,
      stockQuantity: 3,
      availabilityMode: "auto",
      images: ["https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=900"],
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.product.name, "Kongo Emerald Necklace");
    const createdId = createRes.data.product.id;

    // Force sold out
    const soldRes = await admin.patch(`/api/products/${createdId}`, {
      availabilityMode: "force_sold_out",
    });
    assert.equal(soldRes.status, 200);
    assert.equal(soldRes.data.product.inStock, false);

    // Prevent ordering forced-sold-out product via ready-stock checkout
    const intent = await customer.post("/api/payments/create-intent", {
      items: [{ id: createdId, quantity: 1 }],
    });
    assert.equal(intent.status, 200);
    await customer.post("/api/payments/verify", { intentId: intent.data.intentId });

    const blockedOrder = await customer.post("/api/orders", {
      items: [{ id: createdId, quantity: 1 }],
      paymentMethod: "upi",
      paymentIntentId: intent.data.intentId,
      customer: { name: "Meera", email: "meera@example.com", phone: "9999999999", shippingAddress: "Mumbai 400001" },
    });
    assert.equal(blockedOrder.status, 409);

    // Delete created test piece
    const delRes = await admin.del(`/api/products/${createdId}`);
    assert.equal(delRes.status, 200);
  });

  await test("Authoritative server pricing, atomic stock decrement, and payment replay block", async () => {
    const beforeProd = (await guest.get("/api/products")).data.products.find((p) => p.id === sampleProductId);
    const startStock = beforeProd.stockQuantity;

    const intentRes = await customer.post("/api/payments/create-intent", {
      items: [{ id: sampleProductId, quantity: 1 }],
      promoCode: "WELCOME10",
    });
    assert.equal(intentRes.status, 200);
    const expectedTotal = Math.round(beforeProd.price - Math.round(beforeProd.price * 0.1));
    assert.equal(intentRes.data.amount, expectedTotal);

    const verifyRes = await customer.post("/api/payments/verify", {
      intentId: intentRes.data.intentId,
    });
    assert.equal(verifyRes.status, 200);

    const orderRes = await customer.post("/api/orders", {
      items: [{ id: sampleProductId, quantity: 1 }],
      promoCode: "WELCOME10",
      paymentMethod: "upi",
      paymentIntentId: intentRes.data.intentId,
      paymentId: verifyRes.data.verifiedPaymentId,
      customer: { name: "Meera", email: "meera@example.com", phone: "9811122233", shippingAddress: "Mumbai 400001" },
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.order.total, expectedTotal);

    // Stock decremented atomically
    const afterProd = (await guest.get("/api/products")).data.products.find((p) => p.id === sampleProductId);
    assert.equal(afterProd.stockQuantity, startStock - 1);

    // Replay attack using same paymentIntentId MUST fail
    const replayRes = await customer.post("/api/orders", {
      items: [{ id: sampleProductId, quantity: 1 }],
      promoCode: "WELCOME10",
      paymentMethod: "upi",
      paymentIntentId: intentRes.data.intentId,
      customer: { name: "Meera", email: "meera@example.com", phone: "9811122233", shippingAddress: "Mumbai 400001" },
    });
    assert.equal(replayRes.status, 400);
  });

  await test("Bespoke 50% deposit request requires login and verifies server calculation", async () => {
    const guestIntent = await guest.post("/api/payments/create-intent", {
      items: [{ id: sampleProductId, quantity: 1 }],
      purpose: "bespoke_deposit",
    });
    assert.equal(guestIntent.status, 401);

    const prod = (await guest.get("/api/products")).data.products.find((p) => p.id === sampleProductId);
    const intentRes = await customer.post("/api/payments/create-intent", {
      items: [{ id: sampleProductId, quantity: 1 }],
      purpose: "bespoke_deposit",
    });
    assert.equal(intentRes.status, 200);
    assert.equal(intentRes.data.amount, Math.round(prod.price / 2));

    const v = await customer.post("/api/payments/verify", { intentId: intentRes.data.intentId });
    assert.equal(v.status, 200);

    const reqRes = await customer.post("/api/requests", {
      items: [{ id: sampleProductId, quantity: 1 }],
      paymentIntentId: intentRes.data.intentId,
      paymentId: v.data.verifiedPaymentId,
      customer: { name: "Meera", email: "meera@example.com", phone: "9811122233", shippingAddress: "Mumbai 400001" },
    });
    assert.equal(reqRes.status, 201);
    assert.equal(reqRes.data.request.advancePaid, Math.round(prod.price / 2));
  });
} finally {
  server.close();
  fs.rmSync(tempUploads, { recursive: true, force: true });
}

console.log("\n=================================================================");
console.log(`E2E API TESTS: ${total} | PASSED: ${passed} | FAILED: ${total - passed}`);
console.log("=================================================================");
if (passed !== total) process.exit(1);
