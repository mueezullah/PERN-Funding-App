import express from "express";
import { toggleLike, getLikeStatus } from "./like.controller.js";
import { ensureAuthenticated, optionalAuth } from "../auth/auth.middleware.js";
import { writeLimiter } from "../../middlewares/rateLimit.middleware.js";

const router = express.Router();

router.post("/", writeLimiter, ensureAuthenticated, toggleLike);
router.post("/toggle", writeLimiter, ensureAuthenticated, toggleLike);
router.get("/status", optionalAuth, getLikeStatus);

export default router;
