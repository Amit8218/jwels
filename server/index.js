import fs from "node:fs";
import path from "node:path";
import express from "express";
import { fileURLToPath } from "node:url";
import { IS_PROD, PORT, ROOT_DIR, UPLOADS_DIR } from "./config.js";
import { initDatabase } from "./db.js";
import {
  securityHeaders,
  corsMiddleware,
  createRateLimiter,
  attachAuthUser,
} from "./middleware/security.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import uploadRoutes from "./routes/uploads.js";
import orderRoutes from "./routes/orders.js";
import newsletterRoutes from "./routes/newsletter.js";
import adminDashboardRoutes from "./routes/adminDashboard.js";
import reviewRoutes from "./routes/reviews.js";
import settingsRoutes from "./routes/settings.js";

export function createApp({ dbPath } = {}) {
  const db = initDatabase(dbPath);
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(securityHeaders);
  app.use(corsMiddleware);

  // Larger JSON cap strictly on /api/uploads for base64 raster images; tight 200kb cap everywhere else; raw body preserved for webhook
  app.use("/api/uploads", express.json({ limit: "8mb" }));
  app.use("/api", (req, res, next) => {
    if (req.path === "/uploads" || req.path === "/payments/webhook") {
      return next();
    }
    return express.json({ limit: "200kb" })(req, res, next);
  });

  const globalApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 300,
    message: "Too many API requests.",
  });
  app.use("/api", globalApiLimiter);
  app.use("/api", attachAuthUser);

  // Healthcheck
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, status: "ok", env: IS_PROD ? "production" : "development" });
  });

  // API Routes
  app.use("/api", authRoutes);
  app.use("/api", productRoutes);
  app.use("/api", uploadRoutes);
  app.use("/api", orderRoutes);
  app.use("/api", newsletterRoutes);
  app.use("/api", adminDashboardRoutes);
  app.use("/api", reviewRoutes);
  app.use("/api", settingsRoutes);

  // Serve uploaded raster images safely (with nosniff already enforced globally)
  app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
      dotfiles: "deny",
      fallthrough: false,
      setHeaders: (res) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    })
  );

  // Serve built Vite frontend when dist/ exists
  const distDir = path.join(ROOT_DIR, "dist");
  if (fs.existsSync(path.join(distDir, "index.html"))) {
    app.use(express.static(distDir, { dotfiles: "deny" }));
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
        return next();
      }
      return res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
        return next();
      }
      return res
        .status(200)
        .type("html")
        .send(
          "<h1>Backend Running</h1><p>Frontend build folder (dist/) not found yet. Set Build command to <code>npm run build</code> in Hostinger settings and redeploy.</p>"
        );
    });
  }

  // Error handler (never leak stack traces in response)
  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ success: false, error: "Payload too large." });
    }
    if (err?.status === 404) {
      return res.status(404).json({ success: false, error: "Resource not found." });
    }
    console.error("[API Error]", err?.message || err);
    return res.status(500).json({ success: false, error: "Internal server error." });
  });

  return { app, db };
}

export function startServer(port = PORT) {
  const { app } = createApp();
  return app.listen(port, () => {
    console.log(
      `✦ AURA Atelier Server running at http://localhost:${port} (${IS_PROD ? "production" : "development"})`
    );
  });
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  startServer();
}
