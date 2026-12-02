export class AppError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export function badRequest(message = "Request is invalid", code = "BAD_REQUEST") {
  return new AppError(400, code, message);
}

export function validationError(details, message = "Request is invalid") {
  return new AppError(422, "VALIDATION_ERROR", message, details);
}

export function notFound(message = "Resource was not found") {
  return new AppError(404, "NOT_FOUND", message);
}

export function conflict(message, code = "CONFLICT") {
  return new AppError(409, code, message);
}

export function forbidden(message = "You are not allowed to perform this action") {
  return new AppError(403, "FORBIDDEN", message);
}

export function unavailable(message = "A required service is not configured or available") {
  return new AppError(503, "DEPENDENCY_UNAVAILABLE", message);
}
