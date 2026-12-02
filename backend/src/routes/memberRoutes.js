import { Router } from "express";
import * as controller from "../controllers/memberController.js";
import * as membershipController from "../controllers/membershipController.js";
import * as paymentController from "../controllers/paymentController.js";
import { authenticate, authorize } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/errors.js";
import {
  consentBody,
  memberProfileBody,
  membershipListQuery,
  paymentListQuery,
} from "../validators/schemas.js";

const router = Router();

router.use(authenticate, authorize("member"));
router.get("/profile", asyncHandler(controller.myProfile));
router.patch("/profile", validate(memberProfileBody), asyncHandler(controller.updateMyProfile));
router.patch("/whatsapp-consent", validate(consentBody), asyncHandler(controller.whatsappConsent));
router.get("/memberships", validate(membershipListQuery, "query"), asyncHandler(membershipController.listMine));
router.get("/payments", validate(paymentListQuery, "query"), asyncHandler(paymentController.listMine));

export default router;
