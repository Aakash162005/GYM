import { Router } from "express";
import * as controller from "../controllers/registrationController.js";
import { authenticate, authorize } from "../middleware/authenticate.js";
import { registrationRateLimit } from "../middleware/rateLimiters.js";
import { requireIdempotencyKey } from "../middleware/idempotency.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/errors.js";
import { registrationIdParams, registerRequestBody } from "../validators/schemas.js";

const router = Router();

router.post(
  "/",
  authenticate,
  authorize("member"),
  registrationRateLimit,
  requireIdempotencyKey,
  validate(registerRequestBody),
  asyncHandler(controller.create),
);
router.get(
  "/:registrationId",
  authenticate,
  authorize("member", "staff", "admin"),
  validate(registrationIdParams, "params"),
  asyncHandler(controller.get),
);

export default router;
