import "dotenv/config";

const requiredEnvs = ["JWT_SECRET", "REFRESH_TOKEN_SECRET", "DB_PASSWORD"];
const missingEnvs = requiredEnvs.filter((envName) => !process.env[envName]);

if (missingEnvs.length > 0) {
  console.error(
    `🚨 FATAL CONFIG ERROR: Missing required environment variables: ${missingEnvs.join(", ")}`,
  );
  throw new Error(
    `Configuration Failed: Missing env variables [${missingEnvs.join(", ")}]`,
  );
}

const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PRODUCTION = NODE_ENV === "production";

const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "15m";
const REFRESH_TOKEN_TTL_DAYS = process.env.REFRESH_TOKEN_TTL_DAYS
  ? Number(process.env.REFRESH_TOKEN_TTL_DAYS)
  : 7;

const DB_HOST = process.env.DB_HOST || "localhost";
const DB_USER = process.env.DB_USER || "postgres";
const DB_PORT = process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432;
const DB_PASSWORD = process.env.DB_PASSWORD;
const DB_NAME = process.env.DB_NAME || "pern_auth";

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, "");

const rawClientUrl = process.env.CLIENT_URL || "https://fundme-dev.netlify.app";
const parsedOrigins = rawClientUrl
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean)
  .map((item) => (item.startsWith("http") ? item : `https://${item}`))
  .map(normalizeOrigin);

const CLIENT_URL = parsedOrigins[0] || "https://fundme-dev.netlify.app";
const ALLOWED_ORIGINS = Array.from(new Set(parsedOrigins));

const isLocalHttpUrl = (url) => {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
};

// Cookie configuration (all paths and names come from config, never hardcoded in routes)
const REFRESH_COOKIE_NAME = process.env.REFRESH_COOKIE_NAME || "refreshToken";
const CSRF_COOKIE_NAME = process.env.CSRF_COOKIE_NAME || "csrfToken";
const CSRF_HEADER_NAME = process.env.CSRF_HEADER_NAME || "X-CSRF-Token";
// Browser-facing path for auth routes (e.g. "/api/auth" when proxied, or "/auth" direct)
const AUTH_COOKIE_PATH = process.env.AUTH_COOKIE_PATH || "/api/auth";

// Secure cookies are ALWAYS on in production; may be off ONLY for local HTTP development.
const allowInsecureLocal =
  !IS_PRODUCTION && ALLOWED_ORIGINS.every((origin) => isLocalHttpUrl(origin));
const COOKIE_SECURE =
  process.env.COOKIE_SECURE === "false" && allowInsecureLocal
    ? false
    : allowInsecureLocal
      ? false
      : true;

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

const DIDIT_API_KEY =
  process.env.DIDIT_API_KEY ||
  process.env.DIDIT_API_CLIENT_ID ||
  process.env.DIDIT_CLIENT_ID;
const DIDIT_WEBHOOK_SECRET = process.env.DIDIT_WEBHOOK_SECRET;
const DIDIT_WORKFLOW_ID = process.env.DIDIT_WORKFLOW_ID;

const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const AWS_REGION = process.env.AWS_REGION || "us-east-1";
const AWS_S3_BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

export default {
  NODE_ENV,
  IS_PRODUCTION,
  PORT,
  JWT_SECRET,
  REFRESH_TOKEN_SECRET,
  JWT_EXPIRES_IN,
  REFRESH_TOKEN_TTL_DAYS,
  REFRESH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  AUTH_COOKIE_PATH,
  COOKIE_SECURE,
  DB_HOST,
  DB_USER,
  DB_PORT,
  DB_PASSWORD,
  DB_NAME,
  CLIENT_URL,
  ALLOWED_ORIGINS,
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
  AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY,
  AWS_REGION,
  AWS_S3_BUCKET_NAME,
  DIDIT_API_KEY,
  DIDIT_WEBHOOK_SECRET,
  DIDIT_WORKFLOW_ID,
};
