import env from "../../config/env.js";
import prisma from "../../config/prisma.js";
import * as UserModel from "../users/user.model.js";
import { hashPassword, comparePassword } from "../../utils/hash.js";
import {
  generateToken,
  generateOpaqueToken,
  hashToken,
  generateFamilyId,
  generateCsrfToken,
} from "../../utils/jwt.js";
import { getPresignedGetUrl } from "../../utils/s3.service.js";

const getRefreshExpiryDate = () => {
  const ttlMs = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
  return new Date(Date.now() + ttlMs);
};

export const createRefreshSession = async (userId, db = prisma) => {
  const refreshToken = generateOpaqueToken();
  const csrfToken = generateCsrfToken();
  const familyId = generateFamilyId();
  const tokenHash = hashToken(refreshToken);
  const expiresAt = getRefreshExpiryDate();

  const session = await db.refreshSession.create({
    data: {
      user_id: userId,
      family_id: familyId,
      token_hash: tokenHash,
      expires_at: expiresAt,
    },
  });

  return { refreshToken, csrfToken, session };
};

export const signupUser = async (name, username, email, password) => {
  const existingUserEmail = await UserModel.findByEmail(email);
  if (existingUserEmail) {
    return { success: false, status: 409, message: "Email already exists" };
  }
  const existingUsername = await UserModel.findByUsername(username);
  if (existingUsername) {
    return { success: false, status: 409, message: "Username is already taken" };
  }

  const hashedPassword = await hashPassword(password);
  const newUser = await UserModel.create(name, username, email, hashedPassword);

  const role = newUser.role || "user";
  const kyc_verified = newUser.kyc_verified || false;

  const tokenPayload = { email: newUser.email, id: newUser.id, role, kyc_verified };
  const jwtToken = generateToken(tokenPayload);
  const { refreshToken, csrfToken } = await createRefreshSession(newUser.id);

  const redirectTo = role === "admin" ? "/admin/dashboard" : "/feed";
  const avatar = (await getPresignedGetUrl(newUser.avatar_url)) || "";

  return {
    success: true,
    status: 201,
    refreshToken,
    csrfToken,
    data: {
      message: "User registered successfully",
      success: true,
      jwtToken,
      email: newUser.email,
      name: newUser.name,
      username: newUser.username,
      role,
      avatar,
      kyc_verified,
      id: newUser.id,
      redirectTo,
    },
  };
};

export const loginUser = async (email, password) => {
  const user = await UserModel.findByEmail(email);
  const errorMessage =
    "Authentication failed, Email or password is incorrect";

  if (!user) {
    return { success: false, status: 401, message: errorMessage };
  }

  const isPassEqual = await comparePassword(password, user.password);
  if (!isPassEqual) {
    return { success: false, status: 401, message: errorMessage };
  }

  const tokenPayload = {
    email: user.email,
    id: user.id,
    role: user.role,
    kyc_verified: user.kyc_verified,
  };
  const jwtToken = generateToken(tokenPayload);
  const { refreshToken, csrfToken } = await createRefreshSession(user.id);

  const redirectTo =
    user.role === "admin"
      ? "/admin/dashboard"
      : user.role === "user"
        ? "/feed"
        : "/";

  return {
    success: true,
    status: 200,
    refreshToken,
    csrfToken,
    data: {
      message: "Login success",
      success: true,
      jwtToken,
      email,
      name: user.name,
      username: user.username,
      role: user.role,
      avatar: (await getPresignedGetUrl(user.avatar_url)) || "",
      kyc_verified: user.kyc_verified,
      id: user.id,
      redirectTo,
    },
  };
};

/**
 * Atomically rotates a refresh token inside a single DB transaction.
 * - If the token is active and unexpired: marks it revoked, creates a new
 *   hashed token in the same family, links replaced_by_id, returns new tokens.
 * - If an already-revoked token is reused: revokes the ENTIRE session family
 *   so the attacker and victim must re-authenticate.
 */
export const rotateRefreshSession = async (rawToken) => {
  if (!rawToken) {
    return { success: false, status: 401, message: "No refresh token" };
  }

  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const txResult = await prisma.$transaction(async (tx) => {
    // Atomic conditional revoke — only ONE concurrent caller can win this update
    const updated = await tx.refreshSession.updateMany({
      where: {
        token_hash: tokenHash,
        revoked_at: null,
        expires_at: { gt: now },
      },
      data: {
        revoked_at: now,
      },
    });

    if (updated.count === 0) {
      const existing = await tx.refreshSession.findUnique({
        where: { token_hash: tokenHash },
      });

      if (existing && existing.revoked_at) {
        // Reuse detected! Cancel the entire session family.
        await tx.refreshSession.updateMany({
          where: { family_id: existing.family_id },
          data: { revoked_at: now },
        });
        return {
          success: false,
          status: 401,
          reused: true,
          message: "Refresh token reuse detected. Session revoked.",
        };
      }

      return {
        success: false,
        status: 401,
        reused: false,
        message: "Refresh token expired or invalid",
      };
    }

    const oldSession = await tx.refreshSession.findUnique({
      where: { token_hash: tokenHash },
    });

    const user = await tx.user.findUnique({
      where: { id: oldSession.user_id },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
        avatar_url: true,
        kyc_verified: true,
      },
    });

    if (!user) {
      await tx.refreshSession.deleteMany({
        where: { family_id: oldSession.family_id },
      });
      return {
        success: false,
        status: 401,
        reused: false,
        message: "User not found",
      };
    }

    const newRefreshToken = generateOpaqueToken();
    const newCsrfToken = generateCsrfToken();
    const newSession = await tx.refreshSession.create({
      data: {
        user_id: user.id,
        family_id: oldSession.family_id,
        token_hash: hashToken(newRefreshToken),
        expires_at: getRefreshExpiryDate(),
      },
    });

    await tx.refreshSession.update({
      where: { id: oldSession.id },
      data: { replaced_by_id: newSession.id },
    });

    return {
      success: true,
      status: 200,
      user,
      refreshToken: newRefreshToken,
      csrfToken: newCsrfToken,
    };
  });

  if (!txResult.success) {
    return txResult;
  }

  const { user, refreshToken, csrfToken } = txResult;
  const newAccessToken = generateToken({
    email: user.email,
    id: user.id,
    role: user.role,
    kyc_verified: user.kyc_verified,
  });

  const avatar = (await getPresignedGetUrl(user.avatar_url)) || "";

  return {
    success: true,
    status: 200,
    refreshToken,
    csrfToken,
    data: {
      success: true,
      jwtToken: newAccessToken,
      role: user.role,
      name: user.name,
      username: user.username,
      userId: user.id,
      avatar,
      kyc_verified: user.kyc_verified,
    },
  };
};

/**
 * Deletes the whole session family from the database on logout.
 */
export const revokeRefreshSession = async (rawToken) => {
  if (!rawToken) return false;
  const tokenHash = hashToken(rawToken);
  const existing = await prisma.refreshSession.findUnique({
    where: { token_hash: tokenHash },
    select: { family_id: true },
  });
  if (!existing) return false;

  await prisma.refreshSession.deleteMany({
    where: { family_id: existing.family_id },
  });
  return true;
};

/**
 * Deletes expired refresh sessions from the database to keep the table small.
 * Can be called manually via the admin cleanup route or from a scheduled job.
 */
export const cleanupExpiredSessions = async () => {
  const result = await prisma.refreshSession.deleteMany({
    where: {
      expires_at: { lt: new Date() },
    },
  });
  return {
    deletedCount: result.count,
  };
};

export const fetchAllUsers = async () => {
  const rawUsers = await UserModel.findAll();
  const users = await Promise.all(
    rawUsers.map(async (u) => ({
      ...u,
      avatar_url: await getPresignedGetUrl(u.avatar_url),
    }))
  );
  return {
    success: true,
    users,
    totalUsers: users.length,
  };
};

export const updateUserRole = async (userId, newRole) => {
  const allowedRoles = ["user", "moderator", "fundraiser", "admin"];
  if (!allowedRoles.includes(newRole)) {
    return { success: false, status: 400, message: "Invalid role value" };
  }

  const user = await UserModel.findById(userId);
  if (!user) {
    return { success: false, status: 404, message: "User not found" };
  }

  if (newRole === "fundraiser" && !user.kyc_verified) {
    return {
      success: false,
      status: 400,
      message: "Only KYC verified users can be assigned the 'fundraiser' role",
    };
  }

  const updatedUser = await UserModel.update(userId, { role: newRole });
  return {
    success: true,
    status: 200,
    data: {
      message: "Role updated successfully",
      user: updatedUser,
    },
  };
};

export const toggleKycStatus = async (userId, kycVerified) => {
  const user = await UserModel.findById(userId);
  if (!user) {
    return { success: false, status: 404, message: "User not found" };
  }

  let roleToUpdate = null;
  if (!kycVerified && user.role === "fundraiser") {
    roleToUpdate = "user";
  }

  const updatedUser = await UserModel.update(userId, {
    role: roleToUpdate,
    kyc_verified: kycVerified,
  });
  return {
    success: true,
    status: 200,
    data: {
      message: "KYC verification status updated successfully",
      user: updatedUser,
    },
  };
};
