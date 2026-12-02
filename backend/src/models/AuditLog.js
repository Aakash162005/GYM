import mongoose from "mongoose";

const changeSchema = new mongoose.Schema(
  {
    field: { type: String, required: true, maxlength: 120 },
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false, strict: "throw" },
);

const auditLogSchema = new mongoose.Schema(
  {
    actorUserAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "UserAccount", default: null },
    actorType: { type: String, enum: ["admin", "staff", "member", "system", "provider"], required: true },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    entityType: {
      type: String,
      enum: ["Admin", "Member", "UserAccount", "MembershipPlan", "Membership", "Registration", "Payment", "Notification"],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    requestId: { type: String, default: null, maxlength: 100 },
    changes: { type: [changeSchema], default: [] },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    sourceIpHash: { type: String, default: null, maxlength: 128 },
    schemaVersion: { type: Number, min: 1, default: 1, required: true },
  },
  {
    collection: "auditlogs",
    timestamps: { createdAt: true, updatedAt: false },
    strict: "throw",
    versionKey: false,
  },
);

auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ actorUserAccountId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
