import mongoose from "mongoose";

const paymentTransactionSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["collection", "refund"], required: true },
    state: { type: String, enum: ["initiated", "succeeded", "failed"], default: "initiated", required: true },
    amountPaise: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    method: { type: String, enum: ["razorpay", "cash", "card", "bank_transfer", "other"], required: true },
    provider: { type: String, enum: ["razorpay", "manual"], default: "manual", required: true },
    providerOrderId: { type: String, default: null, maxlength: 100 },
    providerPaymentId: { type: String, default: null, maxlength: 100 },
    providerRefundId: { type: String, default: null, maxlength: 100 },
    providerEventIds: { type: [String], default: [] },
    idempotencyKey: { type: String, required: true, minlength: 8, maxlength: 128 },
    receiptNumber: { type: String, default: null, trim: true, maxlength: 100 },
    reason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
      required() { return this.kind === "refund"; },
    },
    recordedByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
    occurredAt: { type: Date, default: Date.now, required: true },
    failureCode: { type: String, default: null, maxlength: 100 },
  },
  { timestamps: false, strict: "throw" },
);

const paymentSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
    registrationId: { type: mongoose.Schema.Types.ObjectId, ref: "Registration", default: null },
    membershipId: { type: mongoose.Schema.Types.ObjectId, ref: "Membership", default: null },
    purpose: {
      type: String,
      enum: ["registration_fee", "membership_fee", "renewal_fee", "other"],
      required: true,
    },
    channel: { type: String, enum: ["online", "offline"], required: true, immutable: true },
    amountDuePaise: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    amountCollectedPaise: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger, required: true },
    amountRefundedPaise: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger, required: true },
    currency: { type: String, enum: ["INR"], default: "INR", required: true },
    dueOn: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ["pending", "partial", "paid", "overdue", "refunded"], default: "pending", required: true },
    isClosed: { type: Boolean, default: false, required: true },
    closedAt: { type: Date, default: null },
    closureReason: { type: String, default: null, trim: true, maxlength: 1000 },
    providerOrderIds: { type: [String], default: [] },
    providerPaymentIds: { type: [String], default: [] },
    transactions: { type: [paymentTransactionSchema], default: [] },
    createdByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  { collection: "payments", timestamps: true, strict: "throw", versionKey: "__v" },
);

paymentSchema.index(
  { registrationId: 1 },
  { unique: true, partialFilterExpression: { registrationId: { $type: "objectId" } } },
);
paymentSchema.index(
  { membershipId: 1, purpose: 1 },
  {
    unique: true,
    partialFilterExpression: { membershipId: { $type: "objectId" } },
  },
);
paymentSchema.index({ memberId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, dueOn: 1 });
paymentSchema.index({ "transactions.providerPaymentId": 1 });

export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
