import express from "express";
import {
  signup,
  login,
  refreshToken,
  logout,
  getAllUsers,
  updateUserRole,
  toggleKycStatus,
  cleanupExpiredSessions,
} from "./auth.controller.js";
import { signupValidation, loginValidation } from "./auth.validation.js";
import {
  ensureAuthenticated,
  ensureAdmin,
  verifyOrigin,
  verifyCsrf,
} from "./auth.middleware.js";
import { authLimiter, sessionLimiter, readLimiter } from "../../middlewares/rateLimit.middleware.js";

const router = express.Router();

router.post("/signup", authLimiter, verifyOrigin, signupValidation, signup);
router.post("/login", authLimiter, verifyOrigin, loginValidation, login);

// Silent token refresh — uses HttpOnly refresh cookie + double-submit CSRF header
router.post("/refresh", sessionLimiter, verifyCsrf, refreshToken);

// Logout — deletes session from DB and clears refresh + CSRF cookies
router.post("/logout", sessionLimiter, verifyCsrf, logout);

router.get("/users", readLimiter, ensureAuthenticated, ensureAdmin, getAllUsers);
router.put("/users/:id/role", readLimiter, ensureAuthenticated, ensureAdmin, updateUserRole);
router.put("/users/:id/kyc", readLimiter, ensureAuthenticated, ensureAdmin, toggleKycStatus);
router.post("/sessions/cleanup", readLimiter, ensureAuthenticated, ensureAdmin, cleanupExpiredSessions);

export default router;
