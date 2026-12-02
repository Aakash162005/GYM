import { timingSafeEqual as cryptoTimingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { Admin } from "../models/Admin.js";
import { Member } from "../models/Member.js";
import { UserAccount } from "../models/UserAccount.js";
import { AppError, forbidden } from "../utils/errors.js";

export async function authenticate(req, res, next) {
  const header = req.get("Authorization") || "";
  const match = /^Bearer ([^\s]+)$/.exec(header);
  if (!match) return next(new AppError(401, "UNAUTHENTICATED", "Sign-in is required."));

  try {
    const claims = jwt.verify(match[1], env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
    if (!claims.sub || !["member", "staff", "admin"].includes(claims.role)) {
      throw new Error("Invalid access token claims.");
    }
    const account = await UserAccount.findById(claims.sub)
      .select("_id role status authVersion")
      .lean();
    if (
      !account ||
      account.status !== "active" ||
      account.role !== claims.role ||
      account.authVersion !== claims.authVersion
    ) {
      throw new AppError(401, "UNAUTHENTICATED", "The session is no longer valid.");
    }

    let profile;
    if (account.role === "member") {
      profile = await Member.findOne({ userAccountId: account._id, status: "active" }).lean();
      if (!profile) throw forbidden("The member profile is not active.");
    } else {
      profile = await Admin.findOne({ userAccountId: account._id, status: "active" }).lean();
      if (!profile) throw forbidden("The staff profile is not active.");
    }

    req.auth = {
      accountId: account._id,
      role: account.role,
      memberId: account.role === "member" ? profile._id : null,
      adminId: account.role === "member" ? null : profile._id,
    };
    return next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    return next(new AppError(401, "UNAUTHENTICATED", "The access token is invalid or expired."));
  }
}

export function authorize(...roles) {
  return function authorizeRole(req, res, next) {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return next(forbidden());
    }
    return next();
  };
}

export function requireCsrf(req, res, next) {
  const origin = req.get("Origin");
  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.get("X-CSRF-Token");
  if (
    !origin ||
    !env.allowedOrigins.includes(origin) ||
    !cookieToken ||
    !headerToken ||
    cookieToken.length !== headerToken.length ||
    !constantTimeEqual(cookieToken, headerToken)
  ) {
    return next(new AppError(403, "CSRF_FAILED", "CSRF or Origin validation failed."));
  }
  return next();
}

function constantTimeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && cryptoTimingSafeEqual(left, right);
}
