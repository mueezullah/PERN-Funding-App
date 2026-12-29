import env from "../../config/env.js";
import * as authService from "./auth.service.js";
import asyncHandler from "../../middlewares/asyncHandler.js";

// ─── Cookie config (driven entirely by env/config) ──────────────────────────
const REFRESH_MAX_AGE_MS = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: "strict",
  maxAge: REFRESH_MAX_AGE_MS,
  path: env.AUTH_COOKIE_PATH,
});

// Readable by frontend JS so it can echo the token in the CSRF header (double-submit cookie)
const getCsrfCookieOptions = () => ({
  httpOnly: false,
  secure: env.COOKIE_SECURE,
  sameSite: "strict",
  maxAge: REFRESH_MAX_AGE_MS,
  path: env.AUTH_COOKIE_PATH,
});

const setAuthCookies = (res, refreshToken, csrfToken) => {
  res.cookie(env.REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.cookie(env.CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
};

const clearAuthCookies = (res) => {
  res.clearCookie(env.REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "strict",
    path: env.AUTH_COOKIE_PATH,
  });
  res.clearCookie(env.CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: "strict",
    path: env.AUTH_COOKIE_PATH,
  });
};

// ─── Controllers ────────────────────────────────────────────────────────────

export const signup = asyncHandler(async (req, res) => {
  const { name, username, email, password } = req.body;
  const result = await authService.signupUser(name, username, email, password);

  if (!result.success) {
    return res
      .status(result.status)
      .json({ message: result.message, success: false });
  }

  setAuthCookies(res, result.refreshToken, result.csrfToken);

  return res.status(result.status).json(result.data);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.loginUser(email, password);

  if (!result.success) {
    return res
      .status(result.status)
      .json({ message: result.message, success: false });
  }

  setAuthCookies(res, result.refreshToken, result.csrfToken);

  return res.status(result.status).json(result.data);
});

/**
 * POST /auth/refresh
 * Atomically rotates the refresh token stored in the HttpOnly cookie,
 * verifies CSRF, and returns a new short-lived access token in the body.
 */
export const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.REFRESH_COOKIE_NAME];
  const result = await authService.rotateRefreshSession(token);

  if (!result.success) {
    clearAuthCookies(res);
    return res
      .status(result.status)
      .json({ message: result.message, success: false });
  }

  setAuthCookies(res, result.refreshToken, result.csrfToken);
  return res.status(result.status).json(result.data);
});

/**
 * POST /auth/logout
 * Deletes the session family from the database and clears both cookies.
 */
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.REFRESH_COOKIE_NAME];
  if (token) {
    await authService.revokeRefreshSession(token);
  }
  clearAuthCookies(res);
  return res
    .status(200)
    .json({ message: "Logged out successfully", success: true });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const result = await authService.fetchAllUsers();
  return res.status(200).json(result);
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  const result = await authService.updateUserRole(id, role);

  if (!result.success) {
    return res
      .status(result.status)
      .json({ message: result.message, success: false });
  }

  return res.status(result.status).json(result.data);
});

export const toggleKycStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { kycVerified } = req.body;
  const result = await authService.toggleKycStatus(id, kycVerified);

  if (!result.success) {
    return res
      .status(result.status)
      .json({ message: result.message, success: false });
  }

  return res.status(result.status).json(result.data);
});

/**
 * POST /auth/sessions/cleanup (Admin only)
 * Deletes expired refresh sessions from the database.
 */
export const cleanupExpiredSessions = asyncHandler(async (req, res) => {
  const { deletedCount } = await authService.cleanupExpiredSessions();
  return res.status(200).json({
    success: true,
    message: `Deleted ${deletedCount} expired session(s)`,
    deletedCount,
  });
});
