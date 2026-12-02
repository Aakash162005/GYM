import mongoose from "mongoose";

const consentSnapshotSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["not_given", "opted_in", "opted_out"], required: true },
    source: { type: String, default: null },
    policyVersion: { type: String, default: null },
    checkedAt: { type: Date, required: true },
  },
  { _id: false, strict: "throw" },
);

const retryRequestSchema = new mongoose.Schema(
  {
    idempotencyKey: { type: String, required: true, minlength: 8, maxlength: 128 },
    reason: { type: String, default: null, trim: true, maxlength: 500 },
    requestedByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", required: true },
    requestedAt: { type: Date, required: true },
  },
  { _id: false, strict: "throw" },
);

const notificationSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
    userAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", required: true },
    eventType: {
      type: String,
      enum: ["registration_received", "registration_approved", "registration_rejected", "membership_start_reminder", "payment_receipt", "payment_reminder", "other"],
      required: true,
    },
    channel: { type: String, enum: ["whatsapp"], default: "whatsapp", required: true },
    templateName: { type: String, default: null, maxlength: 100 },
    templateLanguage: { type: String, default: null, maxlength: 20 },
    templateParameters: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["queued", "skipped_no_consent", "sending", "sent", "delivered", "read", "failed"],
      default: "queued",
      required: true,
    },
    consentSnapshot: { type: consentSnapshotSchema, required: true },
    idempotencyKey: { type: String, required: true, unique: true, maxlength: 200 },
    retryRequests: { type: [retryRequestSchema], default: [] },
    providerEventKeys: { type: [String], default: [] },
    relatedRegistrationId: { type: mongoose.Schema.Types.ObjectId, ref: "Registration", default: null },
    relatedMembershipId: { type: mongoose.Schema.Types.ObjectId, ref: "Membership", default: null },
    relatedPaymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", default: null },
    providerMessageId: { type: String, default: null, maxlength: 200 },
    attemptCount: { type: Number, min: 0, default: 0, required: true },
    nextAttemptAt: { type: Date, default: null },
    lastAttemptAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    failureCode: { type: String, default: null, maxlength: 100 },
  },
  { collection: "notifications", timestamps: true, strict: "throw", versionKey: "__v" },
);

notificationSchema.index({ status: 1, nextAttemptAt: 1 });
notificationSchema.index({ memberId: 1, createdAt: -1 });
notificationSchema.index(
  { providerMessageId: 1 },
  { unique: true, partialFilterExpression: { providerMessageId: { $type: "string" } } },
);

export const Notification =
  mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
