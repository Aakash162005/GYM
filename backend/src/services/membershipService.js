import { env } from "../config/env.js";
import { Membership } from "../models/Membership.js";
import { Payment } from "../models/Payment.js";
import { addCalendarDays, gymToday, membershipStatus } from "../utils/date.js";
import { membershipDto } from "../utils/dto.js";
import { AppError, conflict, notFound } from "../utils/errors.js";
import { getPagination, paginationResult, parseSort } from "../utils/pagination.js";
import { writeAudit } from "./auditService.js";
import { inTransaction } from "./transaction.js";

export async function createForApprovedRegistration(registration, actorAccountId, actorRole, session, requestId) {
  const existing = await Membership.findOne({ registrationId: registration._id }).session(session);
  if (existing) return existing;

  const today = gymToday(env.GYM_TIMEZONE);
  const startsOn = registration.joiningDate;
  const endsOn = addCalendarDays(startsOn, registration.planSnapshot.durationDays - 1);
  const membership = new Membership({
    memberId: registration.memberId,
    planId: registration.planId,
    registrationId: registration._id,
    renewalOfMembershipId: null,
    planSnapshot: registration.planSnapshot,
    startsOn,
    endsOn,
    status: membershipStatus({ status: "upcoming", startsOn, endsOn }, today),
    statusEvaluatedAt: new Date(),
    createdByUserAccountId: actorAccountId,
  });
  await membership.save({ session });
  registration.decision.membershipId = membership._id;
  await registration.save({ session });
  if (registration.paymentId) {
    await Payment.updateOne(
      { _id: registration.paymentId },
      { $set: { membershipId: membership._id } },
      { session },
    );
  }
  await writeAudit({
    session,
    actorUserAccountId: actorAccountId,
    actorType: actorRole,
    action: "membership.created",
    entityType: "Membership",
    entityId: membership._id,
    requestId,
    changes: [],
    metadata: { registrationId: String(registration._id), startsOn, endsOn },
  });
  return membership;
}

export async function listMemberMemberships(memberId, query) {
  const { page, limit, skip } = getPagination(query);
  const sort = parseSort(query.sort, ["startsOn"], { startsOn: -1 });
  const records = await Membership.find({ memberId }).sort(sort).lean();
  const today = gymToday(env.GYM_TIMEZONE);
  const evaluated = records.map((item) => ({
    ...item,
    status: membershipStatus(item, today),
    statusEvaluatedAt: new Date(),
  }));
  const filtered = query.status ? evaluated.filter((item) => item.status === query.status) : evaluated;
  const data = filtered.slice(skip, skip + limit).map(membershipDto);
  return { data, pagination: paginationResult(page, limit, filtered.length) };
}

export async function listAdminMemberships(query) {
  const { page, limit, skip } = getPagination(query);
  const sort = parseSort(query.sort, ["startsOn", "endsOn"], { startsOn: -1 });
  const filter = {};
  if (query.memberId) filter.memberId = query.memberId;
  if (query.from || query.to) {
    filter.startsOn = {};
    if (query.from) filter.startsOn.$gte = query.from;
    if (query.to) filter.startsOn.$lte = query.to;
  }
  const records = await Membership.find(filter).sort(sort).lean();
  const today = gymToday(env.GYM_TIMEZONE);
  const evaluated = records.map((item) => ({ ...item, status: membershipStatus(item, today) }));
  const filtered = query.status ? evaluated.filter((item) => item.status === query.status) : evaluated;
  return {
    data: filtered.slice(skip, skip + limit).map(membershipDto),
    pagination: paginationResult(page, limit, filtered.length),
  };
}

export async function cancelMembership(membershipId, reason, actorAccountId, requestId) {
  return inTransaction(async (session) => {
    const membership = await Membership.findById(membershipId).session(session);
    if (!membership) throw notFound("Membership was not found.");
    if (membership.status === "cancelled") throw conflict("Membership is already cancelled.", "INVALID_STATE");
    const before = membership.status;
    membership.status = "cancelled";
    membership.cancelledAt = new Date();
    membership.cancellationReason = reason;
    membership.statusEvaluatedAt = new Date();
    await membership.save({ session });
    await writeAudit({
      session,
      actorUserAccountId: actorAccountId,
      actorType: "admin",
      action: "membership.cancelled",
      entityType: "Membership",
      entityId: membership._id,
      requestId,
      changes: [{ field: "status", before, after: "cancelled" }],
      metadata: { reason },
    });
    return membershipDto(membership);
  });
}

export function activeMembershipStatus(membership, date = gymToday(env.GYM_TIMEZONE)) {
  return membershipStatus(membership, date);
}
