import { Router } from "express";
import * as notificationController from "../controllers/notificationController.js";
import * as controller from "../controllers/paymentController.js";
import { asyncHandler } from "../utils/errors.js";

const router = Router();
router.post("/razorpay", asyncHandler(controller.razorpayWebhook));
router.get("/whatsapp", notificationController.verifyWhatsApp);
router.post("/whatsapp", asyncHandler(notificationController.whatsappWebhook));

export default router;
