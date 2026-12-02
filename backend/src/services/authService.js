import { randomBytes, randomUUID, createHmac } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { Admin } from "../models/Admin.js";
import { AuditLog } from "../models/AuditLog.js";
import { Member } from "../models/Member.js";
import { UserAccount } from "../models/UserAccount.js";
import { AppError, conflict, forbidden } from "../utils/errors.js";
import { memberDto, userDto } from "../utils/dto.js";
import { inTransaction } from "./transaction.js";

const REFRESH_COOKIE = "sg_refresh";
const REFRESH_COOKIE_PATH = "/api/v1/auth";
const SESSION_LIMIT = 10;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomBytes(32).toString("base64url"), 12);

function hashRefreshToken(token) {
  return createHmac("sha256", env.JWT_REFRESH_SECRET).update(token).digest("hex");
}

function hashUserAgent(userAgent = "") {
  return createHmac("sha256", env.JWT_REFRESH_SECRET).update(userAgent).digest("hex");
}

function createRefreshSession(userAgent) {
  const token = randomBytes(48).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.REFRESH_TOKEN_TTL_DAYS * 86400000);
  return {
    token,
    document: {
      tokenHash: hashRefreshToken(token),
      sessionId: randomUUID(),
      createdAt: now,
      expiresAt,
      revokedAt: null,
      userAgentHash: userAgent ? hashUserAgent(userAgent) : null,
    },
    expiresAt,
  };
}

function signAccessToken(account) {
  return jwt.sign(
    { role: account.role, authVersion: account.authVersion },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: "HS256",
      subject: String(account._id),
      expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
      jwtid: randomUUID(),
    },
  );
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86400000,
  };
}

export function setSessionCookies(res, refreshToken, csrfToken) {
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
  res.cookie("csrfToken", csrfToken, {
    httpOnly: false,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86400000,
  });
}

export function clearSessionCookies(res) {
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  res.clearCookie("csrfToken", {
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  });
}

async function nextMemberNumber(session) {
  const last = await Member.findOne({ memberNumber: /^SG-\d+$/ })
    .sort({ memberNumber: -1 })
    .select("memberNumber")
    .session(session)
    .lean();
  const lastNumber = Number(last?.memberNumber?.slice(3) || 0);
  return `SG-${String(lastNumber + 1).padStart(6, "0")}`;
}

export async function registerMember(input, { requestId }) {
  const phoneE164 = `+91${input.mobileNumber}`;
  const existing = await UserAccount.findOne({ phoneE164 }).select("_id").lean();
  if (existing) throw conflict("An account already uses these sign-in details.", "ACCOUNT_EXISTS");

  const passwordHash = await bcrypt.hash(input.password, 12);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await inTransaction(async (session) => {
        const [account] = await UserAccount.create([{
          email: null,
          phoneE164,
          passwordHash,
          role: "member",
          status: "active",
          passwordChangedAt: new Date(),
          authVersion: 0,
          refreshSessions: [],
        }], { session });
        const now = new Date();
        const [member] = await Member.create([{
          userAccountId: account._id,
          memberNumber: await nextMemberNumber(session),
          fullName: input.fullName,
          status: "active",
          joinedAt: now,
        }], { session });
        await AuditLog.create([{
          actorUserAccountId: account._id,
          actorType: "member",
          action: "member.account_created",
          entityType: "Member",
          entityId: member._id,
          requestId,
          changes: [],
          metadata: { role: "member" },
        }], { session });
        return { user: userDto(account), member: memberDto(member) };
      });
    } catch (error) {
      if (error?.code === 11000) {
        if (error.keyPattern?.phoneE164) {
          throw conflict("An account already uses these sign-in details.", "ACCOUNT_EXISTS");
        }
        if (attempt < 2) continue;
      }
      throw error;
    }
  }
  throw conflict("Could not allocate a unique member number.", "CONFLICT");
}

function sameCredentials(account, password) {
  return bcrypt.compare(password, account.passwordHash);
}

async function ensureProfileActive(account) {
  if (account.role === "member") {
    const member = await Member.findOne({ userAccountId: account._id, status: "active" }).select("_id").lean();
    if (!member) throw forbidden("The member profile is not active.");
  } else {
    const admin = await Admin.findOne({ userAccountId: account._id, status: "active" }).select("_id").lean();
    if (!admin) throw forbidden("The staff profile is not active.");
  }
}

function tokenResult(account) {
  return {
    accessToken: signAccessToken(account),
    tokenType: "Bearer",
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    user: userDto(account),
  };
}

export async function login(input, { userAgent = "" } = {}) {
  const submittedIdentifier = input.identifier.trim();
  const identifier = /^\d{10}$/.test(submittedIdentifier)
    ? `+91${submittedIdentifier}`
    : submittedIdentifier;
  const lookup = identifier.includes("@")
    ? { email: identifier.toLowerCase() }
    : { phoneE164: identifier };
  const account = await UserAccount.findOne(lookup).select("+passwordHash");
  const valid = await sameCredentials(account || { passwordHash: DUMMY_PASSWORD_HASH }, input.password);
  if (!account || !valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email/phone or password is incorrect.");
  }
  if (account.status !== "active") {
    throw new AppError(403, "ACCOUNT_DISABLED", "This account is not active.");
  }
  await ensureProfileActive(account);

  const refresh = createRefreshSession(userAgent);
  account.lastLoginAt = new Date();
  account.refreshSessions.push(refresh.document);
  if (account.refreshSessions.length > SESSION_LIMIT) {
    account.refreshSessions = account.refreshSessions.slice(-SESSION_LIMIT);
  }
  await account.save();
  return { ...tokenResult(account), refreshToken: refresh.token, csrfToken: randomBytes(32).toString("base64url") };
}

export async function refreshSession(refreshToken, { userAgent = "" } = {}) {
  if (!refreshToken) throw new AppError(401, "INVALID_REFRESH_SESSION", "A valid refresh session is required.");
  const tokenHash = hashRefreshToken(refreshToken);
  const account = await UserAccount.findOne({ "refreshSessions.tokenHash": tokenHash });
  const now = new Date();
  const oldSession = account?.refreshSessions.find((item) => item.tokenHash === tokenHash);
  if (
    !account ||
    account.status !== "active" ||
    !oldSession ||
    oldSession.revokedAt ||
    oldSession.expiresAt <= now
  ) {
    throw new AppError(401, "INVALID_REFRESH_SESSION", "Refresh session is invalid, expired, or already used.");
  }
  await ensureProfileActive(account);

  const replacement = createRefreshSession(userAgent);
  const update = await UserAccount.updateOne(
    {
      _id: account._id,
      status: "active",
      refreshSessions: {
        $elemMatch: {
          tokenHash,
          sessionId: oldSession.sessionId,
          revokedAt: null,
          expiresAt: { $gt: now },
        },
      },
    },
    {
      $set: { "refreshSessions.$.revokedAt": now },
      $push: { refreshSessions: { $each: [replacement.document], $slice: -SESSION_LIMIT } },
    },
  );
  if (update.modifiedCount !== 1) {
    throw new AppError(401, "INVALID_REFRESH_SESSION", "Refresh session was already rotated.");
  }
  const freshAccount = await UserAccount.findById(account._id);
  return {
    ...tokenResult(freshAccount),
    refreshToken: replacement.token,
    csrfToken: randomBytes(32).toString("base64url"),
  };
}

export async function logout(accountId, refreshToken) {
  if (refreshToken) {
    const tokenHash = hashRefreshToken(refreshToken);
    await UserAccount.updateOne(
      { _id: accountId, "refreshSessions.tokenHash": tokenHash },
      { $set: { "refreshSessions.$.revokedAt": new Date() } },
    );
  }
}

export async function currentUser(accountId) {
  const account = await UserAccount.findById(accountId).select("email phoneE164 role status").lean();
  if (!account) throw new AppError(401, "UNAUTHENTICATED", "Sign-in is required.");
  const data = { user: userDto(account) };
  if (account.role === "member") {
    const member = await Member.findOne({ userAccountId: account._id }).lean();
    if (member) data.member = memberDto(member);
  } else {
    const admin = await Admin.findOne({ userAccountId: account._id }).select("displayName jobTitle status").lean();
    if (admin) data.admin = { id: String(admin._id), fullName: admin.displayName, jobTitle: admin.jobTitle, status: admin.status };
  }
  return data;
}

export const authCookieNames = Object.freeze({ refresh: REFRESH_COOKIE });
