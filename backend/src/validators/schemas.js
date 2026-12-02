import { z } from "zod";
import { isDateOnly } from "../utils/date.js";

const objectId = z.string().regex(/^[0-9a-f]{24}$/, "Must be a valid ObjectId.");
const dateOnly = z.string().refine(isDateOnly, "Use a real YYYY-MM-DD date.");
const safeInteger = z.number().int().safe();
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const phone = z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Use E.164 format, e.g. +919876543210.");
const mobileNumber = z.string().trim().regex(/^\d{10}$/, "Enter a 10-digit mobile number.");
const password = z.string().min(12).max(128);
const noQuery = z.object({}).strict();
const pageQuery = z.object({
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.string().max(80).optional(),
  status: z.string().max(100).optional(),
}).strict();
export const publicPlansQuery = z.object({
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.string().max(80).optional(),
}).strict();

export const registerBody = z.object({
  fullName: z.string().trim().min(2).max(120),
  mobileNumber,
  password,
}).strict();

export const loginBody = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(128),
}).strict();

export const registerRequestBody = z.object({
  planId: objectId,
  joiningDate: dateOnly,
  paymentPreference: z.enum(["online", "offline"]),
  whatsappConsent: z.boolean().optional(),
}).strict();

export const registrationIdParams = z.object({ registrationId: objectId }).strict();
export const memberIdParams = z.object({ memberId: objectId }).strict();
export const paymentIdParams = z.object({ paymentId: objectId }).strict();
export const planIdParams = z.object({ planId: objectId }).strict();
export const membershipIdParams = z.object({ membershipId: objectId }).strict();

export const decisionApproveBody = z.object({
  note: z.string().trim().max(500).optional(),
}).strict().optional().default({});

export const decisionRejectBody = z.object({
  reason: z.string().trim().min(3).max(1000),
}).strict();

export const planCreateBody = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).optional().default(""),
  durationDays: safeInteger.positive(),
  pricePaise: safeInteger.nonnegative(),
  currency: z.literal("INR").optional().default("INR"),
  isPublished: z.boolean().optional().default(false),
}).strict();

export const planUpdateBody = planCreateBody.partial().strict().refine((value) => Object.keys(value).length > 0, {
  message: "At least one editable plan field is required.",
});

const addressBody = z.object({
  line1: z.string().trim().min(1).max(150).optional(),
  line2: z.string().trim().max(150).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  region: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  countryCode: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
}).strict();

export const memberProfileBody = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  address: addressBody.nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "At least one editable profile field is required.",
});

export const adminMemberUpdateBody = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  status: z.enum(["active", "inactive", "archived"]).optional(),
  address: addressBody.nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: "At least one editable member field is required.",
});

export const consentBody = z.object({
  status: z.enum(["opted_in", "opted_out"]),
  policyVersion: z.string().trim().min(1).max(50).optional(),
}).strict().refine((value) => value.status !== "opted_in" || Boolean(value.policyVersion), {
  message: "policyVersion is required for opt-in.",
  path: ["policyVersion"],
});

export const orderBody = z.object({ registrationId: objectId }).strict();

export const collectionBody = z.object({
  kind: z.literal("collection"),
  amountPaise: safeInteger.positive(),
  method: z.enum(["cash", "card", "bank_transfer", "other"]),
  receiptNumber: z.string().trim().min(1).max(100).optional(),
}).strict();

export const refundBody = z.object({
  amountPaise: safeInteger.positive(),
  reason: z.string().trim().min(3).max(1000),
}).strict();

export const cancelMembershipBody = z.object({
  reason: z.string().trim().min(3).max(1000),
}).strict();

export const memberListQuery = pageQuery.extend({
  status: z.enum(["active", "inactive", "archived"]).optional(),
});

export const registrationListQuery = pageQuery.extend({
  status: z.enum(["pending", "approved", "rejected", "pending,approved", "pending,rejected", "approved,rejected"]).optional(),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
});

export const paymentListQuery = pageQuery.extend({
  status: z.enum(["pending", "partial", "paid", "overdue", "refunded"]).optional(),
  memberId: objectId.optional(),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
});

export const membershipListQuery = pageQuery.extend({
  status: z.enum(["upcoming", "active", "expired", "cancelled"]).optional(),
  memberId: objectId.optional(),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
});

export const notificationListQuery = z.object({
  status: z.enum(["queued", "skipped_no_consent", "sending", "sent", "delivered", "read", "failed"]).optional(),
  memberId: objectId.optional(),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
  sort: z.string().max(80).optional(),
}).strict();

export const notificationIdParams = z.object({ notificationId: objectId }).strict();
export const notificationRetryBody = z.object({
  reason: z.string().trim().max(500).optional(),
}).strict().optional().default({});

export const reportQuery = z.object({
  from: dateOnly,
  to: dateOnly,
  planId: objectId.optional(),
  status: z.enum(["pending", "partial", "paid", "overdue", "refunded"]).optional(),
  channel: z.enum(["online", "offline"]).optional(),
}).strict();

export const dashboardQuery = z.object({
  from: dateOnly.optional(),
  to: dateOnly.optional(),
}).strict();

export const plansListQuery = pageQuery.extend({
  isPublished: z.enum(["true", "false"]).optional(),
  isArchived: z.enum(["true", "false"]).optional(),
});

export const publicGymQuery = z.object({
  locale: z.enum(["en", "en-IN"]).optional(),
}).strict();

export const publicPlanParams = z.object({ planId: objectId }).strict();

export const requestQuery = noQuery;
