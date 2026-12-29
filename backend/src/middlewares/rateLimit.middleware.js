import rateLimit from "express-rate-limit";

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

// Strict: credential endpoints (/auth/login, /auth/signup)
export const authLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  "Too many auth attempts, please try again later."
);

// Moderate: payments, search, and explore feed
export const apiLimiter = createLimiter(
  15 * 60 * 1000,
  100,
  "Too many requests, please try again later."
);

// Strict: S3 image uploads
export const uploadLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  "Too many upload requests, please try again later."
);

// Very strict: paid third-party Didit KYC session creation
export const kycStartLimiter = createLimiter(
  60 * 60 * 1000,
  5,
  "Too many KYC verification attempts, please try again later."
);

// Moderate: session lifecycle (/auth/refresh, /auth/logout)
export const sessionLimiter = createLimiter(
  15 * 60 * 1000,
  60,
  "Too many session requests, please try again later."
);

// Moderate: user-generated write actions (posts, campaigns, comments, likes, follows)
export const writeLimiter = createLimiter(
  15 * 60 * 1000,
  60,
  "Too many write requests, please slow down and try again later."
);

// Broad baseline: general read endpoints & admin routes
export const readLimiter = createLimiter(
  15 * 60 * 1000,
  300,
  "Too many requests, please try again later."
);
