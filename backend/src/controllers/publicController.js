import { env } from "../config/env.js";
import { isWhatsAppConfigured } from "../integrations/whatsappCloudApi.js";
import * as catalogService from "../services/catalogService.js";

export function gym(req, res) {
  catalogService.validatePublicLocale(req.validated.query.locale);
  res.json({ data: catalogService.publicGym() });
}

export async function plans(req, res) {
  res.json({ ...(await catalogService.listPublicPlans(req.validated.query)) });
}

export async function plan(req, res) {
  res.json({ data: await catalogService.getPublicPlan(req.validated.params.planId) });
}

export function settings(req, res) {
  res.json({
    data: {
      gymTimezone: env.GYM_TIMEZONE,
      currency: "INR",
      registrationEnabled: env.REGISTRATION_ENABLED,
    },
  });
}

export function adminSettings(req, res) {
  res.json({
    data: {
      gymTimezone: env.GYM_TIMEZONE,
      currency: "INR",
      registrationEnabled: env.REGISTRATION_ENABLED,
      integrations: {
        razorpayConfigured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET),
        whatsappConfigured: isWhatsAppConfigured(),
      },
    },
  });
}
