import express from "express";
import { getComments, createComment, deleteComment } from "./comment.controller.js";
import { ensureAuthenticated } from "../auth/auth.middleware.js";
import { writeLimiter } from "../../middlewares/rateLimit.middleware.js";

const router = express.Router();

router.get("/", getComments);
router.post("/", writeLimiter, ensureAuthenticated, createComment);
router.delete("/:id", writeLimiter, ensureAuthenticated, deleteComment);

export default router;
