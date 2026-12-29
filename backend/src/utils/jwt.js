import crypto from "crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

// Short-lived access token — sent in Authorization header (default: 15m, configurable via JWT_EXPIRES_IN)
export const generateToken = (payload, expiresIn = env.JWT_EXPIRES_IN || "15m") => {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn });
};

export const verifyToken = (token) => {
  return jwt.verify(token, env.JWT_SECRET);
};

// Opaque cryptographically random refresh token — only its SHA-256 hash is stored in the DB
export const generateOpaqueToken = () => {
  return crypto.randomBytes(48).toString("base64url");
};

export const hashToken = (token) => {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
};

export const generateFamilyId = () => {
  return crypto.randomUUID();
};

export const generateCsrfToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const safeEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};
