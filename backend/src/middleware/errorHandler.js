import mongoose from "mongoose";
import { AppError } from "../utils/errors.js";

export function notFoundHandler(req, res, next) {
  next(new AppError(404, "NOT_FOUND", "The requested endpoint was not found."));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let normalized = error;
  if (error instanceof mongoose.Error.ValidationError) {
    normalized = new AppError(422, "VALIDATION_ERROR", "Request is invalid", Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    })));
  } else if (error instanceof mongoose.Error.CastError) {
    normalized = new AppError(400, "BAD_REQUEST", "A request identifier or value is malformed.");
  } else if (error?.code === 11000) {
    normalized = new AppError(409, "CONFLICT", "The requested record conflicts with an existing unique value.");
  } else if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    normalized = new AppError(400, "BAD_REQUEST", "Request body must be valid JSON.");
  } else if (error?.type === "entity.too.large") {
    normalized = new AppError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the allowed size.");
  } else if (!(error instanceof AppError)) {
    normalized = new AppError(500, "INTERNAL_ERROR", "An unexpected error occurred.");
  }

  if (normalized.status >= 500) {
    console.error(JSON.stringify({
      level: "error",
      requestId: req.requestId,
      name: error?.name || "Error",
      code: error?.code || "UNEXPECTED",
    }));
  }

  res.status(normalized.status).json({
    error: {
      code: normalized.code,
      message: normalized.message,
      ...(normalized.details?.length ? { details: normalized.details } : {}),
      requestId: req.requestId,
    },
  });
}
