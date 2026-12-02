import { Router } from "express";
import * as controller from "../controllers/publicController.js";
import { publicReadRateLimit } from "../middleware/rateLimiters.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/errors.js";
import { publicGymQuery, publicPlanParams, publicPlansQuery } from "../validators/schemas.js";

const router = Router();

router.get("/gym", publicReadRateLimit, validate(publicGymQuery, "query"), controller.gym);
router.get("/settings", publicReadRateLimit, controller.settings);
router.get("/membership-plans", publicReadRateLimit, validate(publicPlansQuery, "query"), asyncHandler(controller.plans));
router.get("/membership-plans/:planId", publicReadRateLimit, validate(publicPlanParams, "params"), asyncHandler(controller.plan));

export default router;
