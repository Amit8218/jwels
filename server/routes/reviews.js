import express from "express";
import { getDb } from "../db.js";
import { generateId } from "../crypto.js";
import { requireAuth, requireAdmin } from "../middleware/security.js";
import { sanitizeText } from "../../src/utils/security.js";

const router = express.Router();

function recalcProductRating(db, productId) {
  const agg = db
    .prepare(
      "SELECT COUNT(*) as cnt, AVG(rating) as avg_rating FROM product_reviews WHERE product_id = ?"
    )
    .get(productId);
  const reviewsCount = Number(agg?.cnt) || 0;
  const rating = reviewsCount > 0 ? Math.round(Number(agg.avg_rating) * 10) / 10 : 5.0;

  db.prepare("UPDATE products SET rating = ?, reviews_count = ? WHERE id = ?").run(
    rating,
    reviewsCount,
    productId
  );

  return { rating, reviewsCount };
}

function rowToReview(r) {
  return {
    id: r.id,
    productId: r.product_id,
    userId: r.user_id,
    orderId: r.order_id,
    authorName: r.author_name,
    rating: Number(r.rating) || 5,
    title: r.title,
    comment: r.comment,
    createdAt: r.created_at,
  };
}

// GET /api/products/:id/reviews — Public verified buyer reviews for a single product
router.get("/products/:id/reviews", (req, res) => {
  const productId = sanitizeText(String(req.params.id || ""), 80);
  if (!productId) {
    return res.status(400).json({ success: false, error: "Invalid product id." });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, product_id, order_id, author_name, rating, title, comment, created_at
       FROM product_reviews
       WHERE product_id = ?
       ORDER BY rowid DESC`
    )
    .all(productId);

  const count = rows.length;
  const averageRating =
    count > 0
      ? Math.round((rows.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / count) * 10) / 10
      : 5.0;

  return res.json({
    success: true,
    reviews: rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      orderId: r.order_id,
      authorName: r.author_name,
      rating: Number(r.rating) || 5,
      title: r.title,
      comment: r.comment,
      createdAt: r.created_at,
    })),
    count,
    averageRating,
  });
});

// GET /api/reviews/mine — Fetch reviews submitted by the currently signed-in buyer
router.get("/reviews/mine", requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM product_reviews WHERE user_id = ? ORDER BY rowid DESC"
    )
    .all(req.user.id);

  return res.json({
    success: true,
    reviews: rows.map(rowToReview),
  });
});

// POST /api/reviews — Verified Buyer submits or updates 5-star review from My Orders
router.post("/reviews", requireAuth, (req, res) => {
  const productId = sanitizeText(String(req.body?.productId || ""), 80);
  const orderId = sanitizeText(String(req.body?.orderId || ""), 80);
  const parsedRating = parseInt(req.body?.rating, 10);
  const title = sanitizeText(String(req.body?.title || ""), 120);
  const comment = sanitizeText(String(req.body?.comment || ""), 1000);

  if (!productId || !orderId) {
    return res.status(400).json({ success: false, error: "Order ID and Product ID are required." });
  }
  if (Number.isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    return res.status(400).json({ success: false, error: "Rating must be between 1 and 5 stars." });
  }
  if (!comment && !title) {
    return res.status(400).json({ success: false, error: "Please write a short review comment." });
  }

  const db = getDb();

  // Verify the logged-in buyer actually purchased this exact product in this order
  const verifiedPurchase = db
    .prepare(
      `SELECT o.id
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.id = ? AND o.user_id = ? AND oi.product_id = ?`
    )
    .get(orderId, req.user.id, productId);

  if (!verifiedPurchase) {
    return res.status(403).json({
      success: false,
      error: "Only verified buyers who purchased this piece in this order can review it.",
    });
  }

  const existing = db
    .prepare(
      "SELECT id FROM product_reviews WHERE user_id = ? AND order_id = ? AND product_id = ?"
    )
    .get(req.user.id, orderId, productId);

  const createdAt = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const authorName = sanitizeText(req.user.name || "Verified Patron", 80);

  let reviewId;
  if (existing) {
    reviewId = existing.id;
    db.prepare(
      "UPDATE product_reviews SET author_name = ?, rating = ?, title = ?, comment = ?, created_at = ? WHERE id = ?"
    ).run(authorName, parsedRating, title, comment, createdAt, reviewId);
  } else {
    reviewId = generateId("rev");
    db.prepare(
      `INSERT INTO product_reviews (id, product_id, user_id, order_id, author_name, rating, title, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      reviewId,
      productId,
      req.user.id,
      orderId,
      authorName,
      parsedRating,
      title,
      comment,
      createdAt
    );
  }

  const { rating, reviewsCount } = recalcProductRating(db, productId);
  const saved = db.prepare("SELECT * FROM product_reviews WHERE id = ?").get(reviewId);

  return res.status(existing ? 200 : 201).json({
    success: true,
    review: rowToReview(saved),
    productRating: rating,
    productReviewsCount: reviewsCount,
  });
});

// DELETE /api/admin/reviews/:id — Admin moderation control to delete any review
router.delete("/admin/reviews/:id", requireAdmin, (req, res) => {
  const reviewId = sanitizeText(String(req.params.id || ""), 80);
  const db = getDb();
  const existing = db
    .prepare("SELECT id, product_id FROM product_reviews WHERE id = ?")
    .get(reviewId);

  if (!existing) {
    return res.status(404).json({ success: false, error: "Review not found." });
  }

  db.prepare("DELETE FROM product_reviews WHERE id = ?").run(reviewId);
  const { rating, reviewsCount } = recalcProductRating(db, existing.product_id);

  return res.json({
    success: true,
    deletedId: reviewId,
    productId: existing.product_id,
    productRating: rating,
    productReviewsCount: reviewsCount,
  });
});

export default router;
