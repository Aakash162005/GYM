import { validationError } from "../utils/errors.js";

export function validate(schema, source = "body") {
  return function validateRequest(req, res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));
      return next(validationError(details));
    }
    req.validated ||= {};
    req.validated[source] = result.data;
    if (source === "body") req.body = result.data;
    return next();
  };
}
