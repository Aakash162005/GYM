import { Router } from "express";
import * as controller from "../controllers/authController.js";
import { authenticate, requireCsrf } from "../middleware/authenticate.js";
import { authRateLimit, registrationRateLimit } from "../middleware/rateLimiters.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/errors.js";
import { loginBody, registerBody } from "../validators/schemas.js";

const router = Router();

router.post("/register", registrationRateLimit, validate(registerBody), asyncHandler(controller.register));
router.post("/login", authRateLimit, validate(loginBody), asyncHandler(controller.login));
router.post("/refresh", requireCsrf, authRateLimit, asyncHandler(controller.refresh));
router.post("/logout", authenticate, requireCsrf, asyncHandler(controller.logout));
router.get("/me", authenticate, asyncHandler(controller.me));

export default router;
