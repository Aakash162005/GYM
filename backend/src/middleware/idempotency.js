import { AppError } from "../utils/errors.js";

export function requireIdempotencyKey(req, res, next) {
  const key = req.get("Idempotency-Key");
  if (!key || key.length < 8 || key.length > 128 || !/^[\x21-\x7E]+$/.test(key)) {
    return next(new AppError(400, "BAD_REQUEST", "A valid Idempotency-Key header is required."));
  }
  req.idempotencyKey = key;
  return next();
}
