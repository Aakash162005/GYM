import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    userAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserAccount",
      required: true,
      unique: true,
    },
    displayName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    jobTitle: { type: String, default: null, trim: true, maxlength: 100 },
    status: { type: String, enum: ["active", "disabled"], default: "active", required: true },
    createdByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
    disabledAt: { type: Date, default: null },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  { collection: "admins", timestamps: true, strict: "throw", versionKey: "__v" },
);

adminSchema.index({ status: 1, displayName: 1 });

export const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);
