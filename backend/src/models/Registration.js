import mongoose from "mongoose";

const planSnapshotSchema = new mongoose.Schema(
  {
    planName: { type: String, required: true, trim: true, maxlength: 100 },
    durationDays: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    pricePaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
    currency: { type: String, enum: ["INR"], required: true },
  },
  { _id: false, strict: "throw" },
);

const decisionSchema = new mongoose.Schema(
  {
    decidedByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
    decidedAt: { type: Date, default: null },
    reason: { type: String, default: null, trim: true, maxlength: 1000 },
    membershipId: { type: mongoose.Schema.Types.ObjectId, ref: "Membership", default: null },
  },
  { _id: false, strict: "throw" },
);

const registrationSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "MembershipPlan", required: true },
    planSnapshot: { type: planSnapshotSchema, required: true },
    joiningDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    paymentPreference: { type: String, enum: ["online", "offline"], required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", required: true },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", default: null },
    idempotencyKey: { type: String, required: true, minlength: 8, maxlength: 128 },
    activeRequestKey: { type: String, default: null },
    decision: { type: decisionSchema, default: () => ({}) },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  { collection: "registrations", timestamps: true, strict: "throw", versionKey: "__v" },
);

registrationSchema.index({ idempotencyKey: 1 }, { unique: true });
registrationSchema.index(
  { activeRequestKey: 1 },
  {
    unique: true,
    partialFilterExpression: { activeRequestKey: { $type: "string" } },
  },
);
registrationSchema.index({ status: 1, createdAt: 1 });
registrationSchema.index({ memberId: 1, createdAt: -1 });
registrationSchema.index({ planId: 1, joiningDate: 1 });

export const Registration =
  mongoose.models.Registration || mongoose.model("Registration", registrationSchema);
