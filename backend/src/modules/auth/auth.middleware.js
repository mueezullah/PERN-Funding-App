import env from "../../config/env.js";
import { verifyToken, safeEqual } from "../../utils/jwt.js";

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, "");

const extractOriginFromReferer = (referer) => {
  if (!referer) return null;
  try {
    return normalizeOrigin(new URL(referer).origin);
  } catch {
    return null;
  }
};

// Verifies the request Origin matches the configured frontend origin(s).
// Used on login/signup (which do not yet have a CSRF cookie).
export const verifyOrigin = (req, res, next) => {
  const originHeader = req.get("origin");
  const refererOrigin = extractOriginFromReferer(req.get("referer"));

  if (originHeader) {
    if (!env.ALLOWED_ORIGINS.includes(normalizeOrigin(originHeader))) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Origin not allowed",
      });
    }
    return next();
  }

  if (refererOrigin) {
    if (!env.ALLOWED_ORIGINS.includes(refererOrigin)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Referer origin not allowed",
      });
    }
    return next();
  }

  // In production, require an Origin or Referer header on login/signup.
  if (env.IS_PRODUCTION) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Missing Origin header",
    });
  }

  return next();
};

// Double-submit cookie CSRF protection for cookie-authenticated routes (/refresh, /logout).
// Do NOT apply this middleware to Stripe or Didit webhooks.
export const verifyCsrf = (req, res, next) => {
  const originHeader = req.get("origin");
  if (originHeader && !env.ALLOWED_ORIGINS.includes(normalizeOrigin(originHeader))) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Origin not allowed",
    });
  }

  const csrfCookie = req.cookies?.[env.CSRF_COOKIE_NAME];
  const csrfHeader = req.get(env.CSRF_HEADER_NAME);

  if (!csrfCookie || !csrfHeader || !safeEqual(csrfCookie, csrfHeader)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Invalid or missing CSRF token",
    });
  }

  return next();
};

// Checks if user is logged in with a valid JWT
export const ensureAuthenticated = (req, res, next) => {
  const auth = req.headers["authorization"];
  if (!auth) {
    return res.status(401).json({
      message: "Unauthorized, JWT token is required",
    });
  }
  try {
    const token = auth.startsWith("Bearer ") ? auth.split(" ")[1] : auth;
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      message: "Unauthorized, JWT token wrong or expired",
    });
  }
};

// Optional auth middleware that attaches req.user if token is present
export const optionalAuth = (req, res, next) => {
  const auth = req.headers["authorization"];
  if (auth) {
    try {
      const token = auth.startsWith("Bearer ") ? auth.split(" ")[1] : auth;
      const decoded = verifyToken(token);
      req.user = decoded;
    } catch (err) {
      // Token optional
    }
  }
  next();
};

// Checks if authenticated user has admin role
export const ensureAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({
      message: "Access denied. Admins only.",
    });
  }
};

/**
 * Reusable Role-Based Access Control (RBAC) middleware generator.
 * Allows access if req.user has any of the specified roles.
 *
 * @param  {...string} allowedRoles - e.g. "admin", "fundraiser"
 * @returns {Function} Express middleware
 */
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Authentication required",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Requires one of [${allowedRoles.join(", ")}] roles`,
      });
    }

    next();
  };
};

export const ensureRole = requireRole;
