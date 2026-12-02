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

const membershipSchema = new mongoose.Schema(
  {
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: "MembershipPlan", required: true },
    registrationId: { type: mongoose.Schema.Types.ObjectId, ref: "Registration", required: true, unique: true },
    renewalOfMembershipId: { type: mongoose.Schema.Types.ObjectId, ref: "Membership", default: null },
    planSnapshot: { type: planSnapshotSchema, required: true },
    startsOn: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    endsOn: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ["upcoming", "active", "expired", "cancelled"], default: "upcoming", required: true },
    statusEvaluatedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: null, trim: true, maxlength: 1000 },
    createdByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", required: true },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  { collection: "memberships", timestamps: true, strict: "throw", versionKey: "__v" },
);

membershipSchema.index({ memberId: 1, startsOn: -1 });
membershipSchema.index({ memberId: 1, status: 1, startsOn: 1 });
membershipSchema.index({ renewalOfMembershipId: 1 });
membershipSchema.index({ status: 1, endsOn: 1 });

export const Membership =
  mongoose.models.Membership || mongoose.model("Membership", membershipSchema);
