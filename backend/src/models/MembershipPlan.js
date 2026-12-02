import mongoose from "mongoose";

const membershipPlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    durationDays: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    pricePaise: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },
    currency: { type: String, enum: ["INR"], default: "INR", required: true },
    isPublished: { type: Boolean, default: false, required: true },
    isArchived: { type: Boolean, default: false, required: true },
    createdByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", required: true },
    updatedByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", required: true },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  { collection: "membershipplans", timestamps: true, strict: "throw", versionKey: "__v" },
);

membershipPlanSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
membershipPlanSchema.index({ isPublished: 1, isArchived: 1, name: 1 });

export const MembershipPlan =
  mongoose.models.MembershipPlan || mongoose.model("MembershipPlan", membershipPlanSchema);
