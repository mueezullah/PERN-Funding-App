import express from "express";
import prisma from "./config/prisma.js";
import { apiLimiter, readLimiter } from "./middlewares/rateLimit.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import campaignRoutes from "./modules/campaigns/campaign.routes.js";
import postRoutes from "./modules/posts/post.routes.js";
import paymentRoutes from "./modules/payments/payments.route.js";
import userRoutes from "./modules/users/user.routes.js";
import commentRoutes from "./modules/comments/comment.routes.js";
import likeRoutes from "./modules/likes/like.routes.js";
import followRoutes from "./modules/follows/follow.routes.js";
import uploadRoutes from "./modules/upload/upload.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import kycRoutes from "./modules/kyc/kyc.routes.js";
import bookmarkRoutes from "./modules/bookmarks/bookmark.routes.js";
import exploreRoutes from "./modules/explore/explore.routes.js";
import searchRoutes from "./modules/search/search.routes.js";

const router = express.Router();

// Readiness health check (verifies DB connectivity)
router.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({ status: "ok", db: "connected" });
  } catch (err) {
    console.error("Health check DB error:", err);
    return res.status(503).json({ status: "error", db: "disconnected" });
  }
});

// Mount module routes
router.use("/auth", authRoutes);
router.use("/campaigns", readLimiter, campaignRoutes);
router.use("/posts", readLimiter, postRoutes);
router.use("/payments", apiLimiter, paymentRoutes);
router.use("/users", readLimiter, userRoutes);
router.use("/comments", readLimiter, commentRoutes);
router.use("/likes", readLimiter, likeRoutes);
router.use("/follows", readLimiter, followRoutes);
router.use("/upload", uploadRoutes);
router.use("/admin", readLimiter, adminRoutes);
router.use("/kyc", kycRoutes);
router.use("/bookmarks", readLimiter, bookmarkRoutes);
router.use("/explore", apiLimiter, exploreRoutes);
router.use("/search", apiLimiter, searchRoutes);

export default router;
