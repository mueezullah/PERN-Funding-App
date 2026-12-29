import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import env from "./config/env.js";
import routes from "./routes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { stripeWebhook } from "./modules/payments/payments.controller.js";
import { diditWebhook } from "./modules/kyc/kyc.controller.js";

const app = express();

// Trust first proxy (API Gateway / Nginx / ALB) so rate limiters see real client IP
app.set("trust proxy", 1);

// ─── 0. HTTP Security Headers ────────────────────────────────────────────────
app.use(helmet());

// ─── 1. Strict CORS Allowlist ────────────────────────────────────────────────
// Only allows configured frontend origin(s) with credentials. Never echoes
// arbitrary origins or uses "*" with credentials.
const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, "");

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser / same-origin requests without an Origin header
    // (e.g., Stripe/Didit webhooks, health checks, server-to-server calls)
    if (!origin) {
      return callback(null, true);
    }
    if (env.ALLOWED_ORIGINS.includes(normalizeOrigin(origin))) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    env.CSRF_HEADER_NAME,
  ],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));

// ─── 2. Webhooks with Raw Body Parsing (NO CSRF) ─────────────────────────────
// STRIPE WEBHOOK: Must receive raw Buffer for HMAC signature verification
app.post(
  "/webhooks/stripe",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

// DIDIT WEBHOOK: Must receive raw Buffer for HMAC signature verification
app.post(
  "/webhooks/didit",
  express.raw({ type: "application/json" }),
  diditWebhook
);

// ─── 3. Global Body Parser & Cookie Parser ──────────────────────────────────
app.use(express.json());
app.use(cookieParser());

// ─── 4. Application Routes ──────────────────────────────────────────────────
app.use(routes);

// ─── 5. Global Error Handler ────────────────────────────────────────────────
app.use(errorHandler);

export default app;
