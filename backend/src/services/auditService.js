import { AuditLog } from "../models/AuditLog.js";

export async function writeAudit({
  session,
  actorUserAccountId = null,
  actorType,
  action,
  entityType,
  entityId,
  requestId = null,
  changes = [],
  metadata = {},
}) {
  const document = {
    actorUserAccountId,
    actorType,
    action,
    entityType,
    entityId,
    requestId,
    changes,
    metadata,
  };
  const [entry] = await AuditLog.create([document], { session });
  return entry;
}
