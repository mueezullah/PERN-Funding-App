import express from "express";
import { createPost, getAllPosts, getUserPosts, deletePost, updatePost, getPostById, pinPost } from "./post.controller.js";
import { ensureAuthenticated } from "../auth/auth.middleware.js";
import { writeLimiter } from "../../middlewares/rateLimit.middleware.js";

const router = express.Router();

// Routes for Posts
router.get("/", getAllPosts);
router.get("/:id", getPostById);
router.get("/user/:userId", getUserPosts);

// Protected routes (require user to be logged in)
router.post("/", writeLimiter, ensureAuthenticated, createPost);
router.put("/:id", writeLimiter, ensureAuthenticated, updatePost);
router.delete("/:id", writeLimiter, ensureAuthenticated, deletePost);

// Pin/unpin — owner only (ownership verified inside controller)
router.patch("/:id/pin", writeLimiter, ensureAuthenticated, pinPost);

export default router;

