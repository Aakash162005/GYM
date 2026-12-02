import mongoose from "mongoose";

const refreshSessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    sessionId: { type: String, required: true },
    createdAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    userAgentHash: { type: String, default: null },
  },
  { _id: false, strict: "throw" },
);

const userAccountSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      default: null,
      set: (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    },
    phoneE164: { type: String, default: null, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "staff", "member"], required: true },
    status: { type: String, enum: ["pending", "active", "disabled"], default: "pending", required: true },
    emailVerifiedAt: { type: Date, default: null },
    phoneVerifiedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: Date.now, required: true },
    authVersion: { type: Number, min: 0, default: 0, required: true },
    refreshSessions: { type: [refreshSessionSchema], default: [] },
    createdByUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  {
    collection: "useraccounts",
    timestamps: true,
    strict: "throw",
    versionKey: "__v",
  },
);

userAccountSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } },
);
userAccountSchema.index(
  { phoneE164: 1 },
  { unique: true, partialFilterExpression: { phoneE164: { $type: "string" } } },
);
userAccountSchema.index({ role: 1, status: 1 });

export const UserAccount =
  mongoose.models.UserAccount || mongoose.model("UserAccount", userAccountSchema);
