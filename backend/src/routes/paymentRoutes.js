import { Router } from "express";
import * as controller from "../controllers/paymentController.js";
import { authenticate, authorize } from "../middleware/authenticate.js";
import { requireIdempotencyKey } from "../middleware/idempotency.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/errors.js";
import { orderBody } from "../validators/schemas.js";

const router = Router();

router.post(
  "/razorpay/orders",
  authenticate,
  authorize("member"),
  requireIdempotencyKey,
  validate(orderBody),
  asyncHandler(controller.createOrder),
);

export default router;
