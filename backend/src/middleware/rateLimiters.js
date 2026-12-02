import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/errors.js";

function rateLimiter(windowMs, limit, message) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler(req, res, next) {
      const resetTime = req.rateLimit?.resetTime;
      if (resetTime) {
        const seconds = Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000));
        res.setHeader("Retry-After", String(seconds));
      }
      next(new AppError(429, "RATE_LIMITED", message));
    },
  });
}

export const authRateLimit = rateLimiter(15 * 60 * 1000, 10, "Too many sign-in attempts. Try again later.");
export const registrationRateLimit = rateLimiter(60 * 60 * 1000, 5, "Too many registration attempts. Try again later.");
export const publicReadRateLimit = rateLimiter(60 * 1000, 120, "Too many requests. Try again shortly.");
