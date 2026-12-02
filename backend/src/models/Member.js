import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, maxlength: 150 },
    line2: { type: String, trim: true, maxlength: 150 },
    city: { type: String, trim: true, maxlength: 100 },
    region: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    countryCode: { type: String, uppercase: true, trim: true, match: /^[A-Z]{2}$/ },
  },
  { _id: false, strict: "throw" },
);

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, minlength: 2, maxlength: 120 },
    phoneE164: { type: String, trim: true, match: /^\+[1-9]\d{7,14}$/ },
    relationship: { type: String, trim: true, maxlength: 60 },
  },
  { _id: false, strict: "throw" },
);

const consentHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["opted_in", "opted_out"], required: true },
    source: {
      type: String,
      enum: ["registration_form", "member_settings", "admin_recorded", "provider_opt_out"],
      required: true,
    },
    policyVersion: { type: String, default: null, maxlength: 50 },
    changedAt: { type: Date, required: true },
    recordedByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
  },
  { _id: false, strict: "throw" },
);

const whatsappConsentSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["not_given", "opted_in", "opted_out"], default: "not_given", required: true },
    source: {
      type: String,
      enum: ["registration_form", "member_settings", "admin_recorded", "provider_opt_out"],
      default: null,
    },
    policyVersion: { type: String, default: null, maxlength: 50 },
    updatedAt: { type: Date, default: null },
    history: { type: [consentHistorySchema], default: [] },
  },
  { _id: false, strict: "throw" },
);

const memberSchema = new mongoose.Schema(
  {
    userAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserAccount",
      required: true,
      unique: true,
    },
    memberNumber: { type: String, required: true, unique: true, immutable: true, trim: true },
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    dateOfBirth: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ },
    address: { type: addressSchema, default: null },
    emergencyContact: { type: emergencyContactSchema, default: null },
    whatsappConsent: { type: whatsappConsentSchema, default: () => ({}) },
    status: { type: String, enum: ["active", "inactive", "archived"], default: "active", required: true },
    joinedAt: { type: Date, default: Date.now, required: true },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  { collection: "members", timestamps: true, strict: "throw", versionKey: "__v" },
);

memberSchema.index({ status: 1, fullName: 1 });
memberSchema.index({ "whatsappConsent.status": 1 });

export const Member = mongoose.models.Member || mongoose.model("Member", memberSchema);
