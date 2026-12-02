import { randomUUID } from "node:crypto";

export function requestContext(req, res, next) {
  const incoming = req.get("X-Request-Id");
  req.requestId = incoming && /^[a-zA-Z0-9._:-]{1,100}$/.test(incoming) ? incoming : randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
}
