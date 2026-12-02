import { Router } from "express";
import * as analyticsController from "../controllers/analyticsController.js";
import * as catalogController from "../controllers/catalogController.js";
import * as memberController from "../controllers/memberController.js";
import * as membershipController from "../controllers/membershipController.js";
import * as notificationController from "../controllers/notificationController.js";
import * as paymentController from "../controllers/paymentController.js";
import * as registrationController from "../controllers/registrationController.js";
import * as publicController from "../controllers/publicController.js";
import { authenticate, authorize } from "../middleware/authenticate.js";
import { requireIdempotencyKey } from "../middleware/idempotency.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/errors.js";
import {
  adminMemberUpdateBody,
  cancelMembershipBody,
  collectionBody,
  dashboardQuery,
  decisionApproveBody,
  decisionRejectBody,
  memberIdParams,
  memberListQuery,
  membershipIdParams,
  membershipListQuery,
  notificationIdParams,
  notificationListQuery,
  notificationRetryBody,
  paymentIdParams,
  paymentListQuery,
  planCreateBody,
  planIdParams,
  plansListQuery,
  planUpdateBody,
  refundBody,
  registrationIdParams,
  registrationListQuery,
  reportQuery,
} from "../validators/schemas.js";

const router = Router();

router.use(authenticate, authorize("staff", "admin"));

router.get("/dashboard/summary", validate(dashboardQuery, "query"), asyncHandler(analyticsController.dashboard));

router.get("/registrations", validate(registrationListQuery, "query"), asyncHandler(registrationController.listAdmin));
router.post(
  "/registrations/:registrationId/approve",
  validate(registrationIdParams, "params"),
  validate(decisionApproveBody),
  asyncHandler(registrationController.approve),
);
router.post(
  "/registrations/:registrationId/reject",
  validate(registrationIdParams, "params"),
  validate(decisionRejectBody),
  asyncHandler(registrationController.reject),
);

router.get("/members", validate(memberListQuery, "query"), asyncHandler(memberController.listMembers));
router.get("/members/:memberId", validate(memberIdParams, "params"), asyncHandler(memberController.memberDetail));
router.patch(
  "/members/:memberId",
  validate(memberIdParams, "params"),
  validate(adminMemberUpdateBody),
  asyncHandler(memberController.updateMember),
);

router.get("/membership-plans", validate(plansListQuery, "query"), asyncHandler(catalogController.listAdminPlans));
router.post(
  "/membership-plans",
  authorize("admin"),
  validate(planCreateBody),
  asyncHandler(catalogController.createPlan),
);
router.patch(
  "/membership-plans/:planId",
  authorize("admin"),
  validate(planIdParams, "params"),
  validate(planUpdateBody),
  asyncHandler(catalogController.updatePlan),
);
router.post(
  "/membership-plans/:planId/archive",
  authorize("admin"),
  validate(planIdParams, "params"),
  asyncHandler(catalogController.archivePlan),
);

router.get("/memberships", validate(membershipListQuery, "query"), asyncHandler(membershipController.listAdmin));
router.post(
  "/memberships/:membershipId/cancel",
  authorize("admin"),
  validate(membershipIdParams, "params"),
  validate(cancelMembershipBody),
  asyncHandler(membershipController.cancel),
);

router.post(
  "/payments/:paymentId/transactions",
  requireIdempotencyKey,
  validate(paymentIdParams, "params"),
  validate(collectionBody),
  asyncHandler(paymentController.recordOffline),
);
router.get("/payments", validate(paymentListQuery, "query"), asyncHandler(paymentController.listAdmin));
router.post(
  "/payments/:paymentId/refunds",
  authorize("admin"),
  requireIdempotencyKey,
  validate(paymentIdParams, "params"),
  validate(refundBody),
  asyncHandler(paymentController.refund),
);

router.get("/notifications", validate(notificationListQuery, "query"), asyncHandler(notificationController.listAdmin));
router.post(
  "/notifications/:notificationId/retry",
  authorize("admin"),
  requireIdempotencyKey,
  validate(notificationIdParams, "params"),
  validate(notificationRetryBody),
  asyncHandler(notificationController.retry),
);

router.get("/reports/memberships", validate(reportQuery, "query"), asyncHandler(analyticsController.membershipReport));
router.get("/reports/payments", validate(reportQuery, "query"), asyncHandler(analyticsController.paymentReport));
router.get("/settings", authorize("admin"), publicController.adminSettings);

export default router;
