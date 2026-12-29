import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";

// Ensure deterministic test env before importing app/config
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret";
process.env.DB_PASSWORD = "test-db-password";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.AUTH_COOKIE_PATH = "/api/auth";
process.env.COOKIE_SECURE = "false";

// In-memory store simulating Prisma RefreshSession + User tables with atomic tx semantics
const mockState = {
  users: [],
  sessions: [],
  nextSessionId: 1,
};

const matchesWhere = (row, where = {}) => {
  for (const [key, value] of Object.entries(where)) {
    if (value && typeof value === "object" && "gt" in value) {
      if (!(row[key] > value.gt)) return false;
    } else if (row[key] !== value) {
      return false;
    }
  }
  return true;
};

const makeTx = () => ({
  refreshSession: {
    create: async ({ data }) => {
      const row = {
        id: mockState.nextSessionId++,
        created_at: new Date(),
        revoked_at: null,
        replaced_by_id: null,
        ...data,
      };
      mockState.sessions.push(row);
      return { ...row };
    },
    findUnique: async ({ where }) => {
      const found = mockState.sessions.find((s) => matchesWhere(s, where));
      return found ? { ...found } : null;
    },
    update: async ({ where, data }) => {
      const found = mockState.sessions.find((s) => matchesWhere(s, where));
      if (!found) throw new Error("Session not found");
      Object.assign(found, data);
      return { ...found };
    },
    updateMany: async ({ where, data }) => {
      let count = 0;
      for (const s of mockState.sessions) {
        if (matchesWhere(s, where)) {
          Object.assign(s, data);
          count++;
        }
      }
      return { count };
    },
    deleteMany: async ({ where }) => {
      const before = mockState.sessions.length;
      mockState.sessions = mockState.sessions.filter((s) => !matchesWhere(s, where));
      return { count: before - mockState.sessions.length };
    },
  },
  user: {
    findUnique: async ({ where }) => {
      const found = mockState.users.find((u) => matchesWhere(u, where));
      return found ? { ...found } : null;
    },
  },
});

vi.mock("../../config/prisma.js", () => {
  const tx = makeTx();
  return {
    default: {
      ...tx,
      $transaction: async (cb) => cb(tx),
      $connect: async () => {},
    },
  };
});

vi.mock("../../utils/s3.service.js", () => ({
  getPresignedGetUrl: async () => "",
  sanitizeMediaUrl: (u) => u,
}));

vi.mock("../../utils/hash.js", () => ({
  hashPassword: async (p) => `hashed:${p}`,
  comparePassword: async (p, h) => h === `hashed:${p}`,
}));

// Import app AFTER mocks & env are configured
const { default: app } = await import("../../app.js");
const { hashToken } = await import("../../utils/jwt.js");

const ALLOWED_ORIGIN = "http://localhost:5173";

const extractCookies = (setCookieHeader = []) => {
  const map = {};
  for (const raw of setCookieHeader) {
    const [pair] = raw.split(";");
    const idx = pair.indexOf("=");
    if (idx > -1) {
      map[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  }
  return map;
};

describe("Authentication security suite", () => {
  beforeEach(() => {
    mockState.users = [
      {
        id: 1,
        name: "Alice Tester",
        username: "alice",
        email: "alice@example.com",
        password: "hashed:password123",
        role: "user",
        avatar_url: null,
        kyc_verified: false,
      },
    ];
    mockState.sessions = [];
    mockState.nextSessionId = 1;
  });

  const loginAsAlice = async () => {
    const res = await request(app)
      .post("/auth/login")
      .set("Origin", ALLOWED_ORIGIN)
      .send({ email: "alice@example.com", password: "password123" });
    return res;
  };

  it("logs in, returns access token in body, sets scoped HttpOnly SameSite=Strict refresh cookie and CSRF cookie, stores only hash", async () => {
    const res = await loginAsAlice();

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.jwtToken).toBe("string");

    const setCookies = res.headers["set-cookie"] || [];
    const refreshRaw = setCookies.find((c) => c.startsWith("refreshToken="));
    const csrfRaw = setCookies.find((c) => c.startsWith("csrfToken="));

    expect(refreshRaw).toBeTruthy();
    expect(refreshRaw).toMatch(/HttpOnly/i);
    expect(refreshRaw).toMatch(/SameSite=Strict/i);
    expect(refreshRaw).toMatch(/Path=\/api\/auth/i);

    expect(csrfRaw).toBeTruthy();
    expect(csrfRaw).toMatch(/SameSite=Strict/i);
    expect(csrfRaw).toMatch(/Path=\/api\/auth/i);

    const cookies = extractCookies(setCookies);
    expect(mockState.sessions).toHaveLength(1);
    expect(mockState.sessions[0].token_hash).toBe(hashToken(cookies.refreshToken));
    expect(mockState.sessions[0].token_hash).not.toBe(cookies.refreshToken);
  });

  it("rejects login from an unauthorized Origin", async () => {
    const res = await request(app)
      .post("/auth/login")
      .set("Origin", "https://evil.example.com")
      .send({ email: "alice@example.com", password: "password123" });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(mockState.sessions).toHaveLength(0);
  });

  it("rotates refresh token atomically and issues a new access token", async () => {
    const loginRes = await loginAsAlice();
    const cookies = extractCookies(loginRes.headers["set-cookie"]);

    const refreshRes = await request(app)
      .post("/auth/refresh")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Cookie", [
        `refreshToken=${cookies.refreshToken}`,
        `csrfToken=${cookies.csrfToken}`,
      ])
      .set("X-CSRF-Token", cookies.csrfToken);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.success).toBe(true);
    expect(typeof refreshRes.body.jwtToken).toBe("string");

    const nextCookies = extractCookies(refreshRes.headers["set-cookie"]);
    expect(nextCookies.refreshToken).not.toBe(cookies.refreshToken);

    expect(mockState.sessions).toHaveLength(2);
    const oldRow = mockState.sessions.find((s) => s.id === 1);
    const newRow = mockState.sessions.find((s) => s.id === 2);
    expect(oldRow.revoked_at).toBeTruthy();
    expect(oldRow.replaced_by_id).toBe(newRow.id);
    expect(newRow.family_id).toBe(oldRow.family_id);
    expect(newRow.token_hash).toBe(hashToken(nextCookies.refreshToken));
  });

  it("revokes the entire session family if an old refresh token is reused", async () => {
    const loginRes = await loginAsAlice();
    const firstCookies = extractCookies(loginRes.headers["set-cookie"]);

    const firstRefresh = await request(app)
      .post("/auth/refresh")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Cookie", [
        `refreshToken=${firstCookies.refreshToken}`,
        `csrfToken=${firstCookies.csrfToken}`,
      ])
      .set("X-CSRF-Token", firstCookies.csrfToken);
    expect(firstRefresh.status).toBe(200);
    const secondCookies = extractCookies(firstRefresh.headers["set-cookie"]);

    // Attacker replays the OLD refresh token
    const replayRes = await request(app)
      .post("/auth/refresh")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Cookie", [
        `refreshToken=${firstCookies.refreshToken}`,
        `csrfToken=${firstCookies.csrfToken}`,
      ])
      .set("X-CSRF-Token", firstCookies.csrfToken);
    expect(replayRes.status).toBe(401);

    // The legitimate newest token in the same family must now also be revoked
    const afterReuseRes = await request(app)
      .post("/auth/refresh")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Cookie", [
        `refreshToken=${secondCookies.refreshToken}`,
        `csrfToken=${secondCookies.csrfToken}`,
      ])
      .set("X-CSRF-Token", secondCookies.csrfToken);
    expect(afterReuseRes.status).toBe(401);
    expect(mockState.sessions.every((s) => s.revoked_at !== null)).toBe(true);
  });

  it("deletes the session from the database and clears refresh and CSRF cookies on logout", async () => {
    const loginRes = await loginAsAlice();
    const cookies = extractCookies(loginRes.headers["set-cookie"]);
    expect(mockState.sessions).toHaveLength(1);

    const logoutRes = await request(app)
      .post("/auth/logout")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Cookie", [
        `refreshToken=${cookies.refreshToken}`,
        `csrfToken=${cookies.csrfToken}`,
      ])
      .set("X-CSRF-Token", cookies.csrfToken);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);
    expect(mockState.sessions).toHaveLength(0);

    const setCookies = logoutRes.headers["set-cookie"] || [];
    expect(setCookies.some((c) => c.startsWith("refreshToken=;"))).toBe(true);
    expect(setCookies.some((c) => c.startsWith("csrfToken=;"))).toBe(true);
  });

  it("handles two simultaneous refreshes atomically (only one succeeds)", async () => {
    const loginRes = await loginAsAlice();
    const cookies = extractCookies(loginRes.headers["set-cookie"]);

    const doRefresh = () =>
      request(app)
        .post("/auth/refresh")
        .set("Origin", ALLOWED_ORIGIN)
        .set("Cookie", [
          `refreshToken=${cookies.refreshToken}`,
          `csrfToken=${cookies.csrfToken}`,
        ])
        .set("X-CSRF-Token", cookies.csrfToken);

    const [r1, r2] = await Promise.all([doRefresh(), doRefresh()]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 401]);
  });

  it("rejects refresh and logout when CSRF token is missing or mismatched", async () => {
    const loginRes = await loginAsAlice();
    const cookies = extractCookies(loginRes.headers["set-cookie"]);

    const refreshNoCsrf = await request(app)
      .post("/auth/refresh")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Cookie", [
        `refreshToken=${cookies.refreshToken}`,
        `csrfToken=${cookies.csrfToken}`,
      ]);
    expect(refreshNoCsrf.status).toBe(403);

    const logoutBadCsrf = await request(app)
      .post("/auth/logout")
      .set("Origin", ALLOWED_ORIGIN)
      .set("Cookie", [
        `refreshToken=${cookies.refreshToken}`,
        `csrfToken=${cookies.csrfToken}`,
      ])
      .set("X-CSRF-Token", "wrong-token");
    expect(logoutBadCsrf.status).toBe(403);
    expect(mockState.sessions).toHaveLength(1);
  });

  it("does not apply CSRF protection to Stripe webhook route", async () => {
    const res = await request(app)
      .post("/webhooks/stripe")
      .set("Content-Type", "application/json")
      .send("{}");

    // Must reach webhook handler (400 missing signature), NOT 403 CSRF
    expect(res.status).not.toBe(403);
  });
});
