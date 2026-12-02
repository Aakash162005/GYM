import { env } from "../config/env.js";
import { AuditLog } from "../models/AuditLog.js";
import { Member } from "../models/Member.js";
import { MembershipPlan } from "../models/MembershipPlan.js";
import { Payment } from "../models/Payment.js";
import { Registration } from "../models/Registration.js";
import { UserAccount } from "../models/UserAccount.js";
import { gymToday, membershipStatus } from "../utils/date.js";
import { idOf, memberDto, paymentDto } from "../utils/dto.js";
import { AppError, conflict, notFound, unavailable, validationError } from "../utils/errors.js";
import { getPagination, paginationResult, parseSort } from "../utils/pagination.js";
import { writeAudit } from "./auditService.js";
import { createForApprovedRegistration } from "./membershipService.js";
import { inTransaction } from "./transaction.js";
import { enqueueWhatsAppNotification } from "./whatsappNotificationService.js";

function snapshotOf(plan) {
  return {
    planName: plan.name,
    durationDays: plan.durationDays,
    pricePaise: plan.pricePaise,
    currency: plan.currency,
  };
}

function registrationPaymentDto(payment) {
  if (!payment) return null;
  return {
    id: idOf(payment._id),
    status: payment.status,
    amountDuePaise: payment.amountDuePaise,
    currency: payment.currency,
  };
}

export function registrationDto(registration, { member, payment } = {}) {
  return {
    id: idOf(registration._id),
    status: registration.status,
    ...(member ? { member } : {}),
    joiningDate: registration.joiningDate,
    paymentPreference: registration.paymentPreference,
    planSnapshot: registration.planSnapshot,
    paymentId: idOf(registration.paymentId),
    payment: registrationPaymentDto(payment),
    decision: registration.decision?.decidedAt
      ? {
          decidedByUserAccountId: idOf(registration.decision.decidedByUserAccountId),
          decidedAt: registration.decision.decidedAt,
          reason: registration.decision.reason,
          membershipId: idOf(registration.decision.membershipId),
        }
      : null,
    createdAt: registration.createdAt,
  };
}

async function registrationWithPayment(registration, session) {
  if (!registration?.paymentId) return { registration, payment: null };
  const payment = await Payment.findById(registration.paymentId).session(session || null);
  return { registration, payment };
}

export async function createRegistration(input, memberId, accountId, idempotencyKey, requestId) {
  if (!env.REGISTRATION_ENABLED) throw new AppError(503, "DEPENDENCY_UNAVAILABLE", "Online registration is temporarily disabled.");
  if (input.joiningDate < gymToday(env.GYM_TIMEZONE)) {
    throw validationError([{ field: "joiningDate", message: "Must be today or later in gym timezone." }]);
  }

  const existingByKey = await Registration.findOne({ idempotencyKey });
  if (existingByKey) {
    if (
      String(existingByKey.memberId) !== String(memberId) ||
      String(existingByKey.planId) !== input.planId ||
      existingByKey.joiningDate !== input.joiningDate ||
      existingByKey.paymentPreference !== input.paymentPreference
    ) {
      throw conflict("Idempotency key was already used with different registration details.", "IDEMPOTENCY_KEY_REUSED");
    }
    const { payment } = await registrationWithPayment(existingByKey);
    return { registration: registrationDto(existingByKey, { payment }), payment: payment ? paymentDto(payment) : null, replayed: true };
  }

  const plan = await MembershipPlan.findOne({
    _id: input.planId,
    isPublished: true,
    isArchived: false,
  }).lean();
  if (!plan) throw notFound("Published membership plan was not found.");

  const activeRequestKey = `${memberId}:${plan._id}:${input.joiningDate}`;
  try {
    return await inTransaction(async (session) => {
      const currentMember = await Member.findOne({ _id: memberId, status: "active" }).session(session);
      if (!currentMember) throw forbiddenMember();

      const duplicate = await Registration.findOne({ activeRequestKey }).session(session);
      if (duplicate) throw conflict("An active registration already exists for this plan and joining date.", "DUPLICATE_REGISTRATION");

      if (input.whatsappConsent === true && currentMember.whatsappConsent.status !== "opted_in") {
        const now = new Date();
        currentMember.whatsappConsent.status = "opted_in";
        currentMember.whatsappConsent.source = "registration_form";
        currentMember.whatsappConsent.policyVersion = env.WHATSAPP_POLICY_VERSION;
        currentMember.whatsappConsent.updatedAt = now;
        currentMember.whatsappConsent.history.push({
          status: "opted_in",
          source: "registration_form",
          policyVersion: env.WHATSAPP_POLICY_VERSION,
          changedAt: now,
          recordedByUserAccountId: accountId,
        });
        await currentMember.save({ session });
      }

      const [registration] = await Registration.create([{
        memberId,
        planId: plan._id,
        planSnapshot: snapshotOf(plan),
        joiningDate: input.joiningDate,
        paymentPreference: input.paymentPreference,
        status: "pending",
        idempotencyKey,
        activeRequestKey,
        decision: {},
      }], { session });

      let payment = null;
      if (plan.pricePaise > 0) {
        [payment] = await Payment.create([{
          memberId,
          registrationId: registration._id,
          purpose: "registration_fee",
          channel: input.paymentPreference,
          amountDuePaise: plan.pricePaise,
          amountCollectedPaise: 0,
          amountRefundedPaise: 0,
          currency: plan.currency,
          status: "pending",
          isClosed: false,
        }], { session });
        registration.paymentId = payment._id;
        await registration.save({ session });
      }

      await AuditLog.create([{
        actorUserAccountId: accountId,
        actorType: "member",
        action: "registration.submitted",
        entityType: "Registration",
        entityId: registration._id,
        requestId,
        changes: [],
        metadata: { planId: String(plan._id), joiningDate: input.joiningDate, paymentPreference: input.paymentPreference },
      }], { session });
      await enqueueWhatsAppNotification({
        memberId: currentMember._id,
        eventType: "registration_received",
        idempotencyKey: `whatsapp:registration:${registration._id}:received`,
        parameters: [currentMember.fullName, plan.name, input.joiningDate],
        relatedRegistrationId: registration._id,
        session,
      });

      return {
        registration: registrationDto(registration, { payment }),
        payment: payment ? paymentDto(payment) : null,
        replayed: false,
      };
    });
  } catch (error) {
    if (error?.code === 11000) {
      if (error.keyPattern?.idempotencyKey) {
        const created = await Registration.findOne({ idempotencyKey });
        if (created) {
          const { payment } = await registrationWithPayment(created);
          if (
            String(created.memberId) === String(memberId) &&
            String(created.planId) === input.planId &&
            created.joiningDate === input.joiningDate &&
            created.paymentPreference === input.paymentPreference
          ) {
            return { registration: registrationDto(created, { payment }), payment: payment ? paymentDto(payment) : null, replayed: true };
          }
          throw conflict("Idempotency key was already used with different details.", "IDEMPOTENCY_KEY_REUSED");
        }
      }
      if (error.keyPattern?.activeRequestKey) {
        throw conflict("An active registration already exists for this plan and joining date.", "DUPLICATE_REGISTRATION");
      }
    }
    throw error;
  }
}

function forbiddenMember() {
  return new AppError(403, "FORBIDDEN", "The member profile is not active.");
}

export async function getRegistration(registrationId, auth) {
  const filter = { _id: registrationId };
  if (auth.role === "member") filter.memberId = auth.memberId;
  const registration = await Registration.findOne(filter).lean();
  if (!registration) throw notFound("Registration was not found.");
  const [payment, member] = await Promise.all([
    registration.paymentId ? Payment.findById(registration.paymentId).lean() : null,
    auth.role === "member" ? null : Member.findById(registration.memberId).lean(),
  ]);
  let memberSummary;
  if (member) {
    const account = await UserAccount.findById(member.userAccountId).select("email phoneE164").lean();
    memberSummary = {
      id: String(member._id),
      fullName: member.fullName,
      memberNumber: member.memberNumber,
      ...(account?.email ? { email: account.email } : {}),
      ...(account?.phoneE164 ? { phoneE164: account.phoneE164 } : {}),
    };
  }
  return registrationDto(registration, { payment, member: memberSummary });
}

export async function listRegistrations(query) {
  const { page, limit, skip } = getPagination(query);
  const sort = parseSort(query.sort, ["createdAt", "joiningDate"], { createdAt: 1 });
  const filter = {};
  if (query.status) filter.status = query.status.includes(",") ? { $in: query.status.split(",") } : query.status;
  if (query.from || query.to) {
    filter.joiningDate = {};
    if (query.from) filter.joiningDate.$gte = query.from;
    if (query.to) filter.joiningDate.$lte = query.to;
  }
  const [records, totalItems] = await Promise.all([
    Registration.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Registration.countDocuments(filter),
  ]);
  const memberIds = [...new Set(records.map((record) => String(record.memberId)))];
  const members = await Member.find({ _id: { $in: memberIds } }).select("memberNumber fullName userAccountId").lean();
  const accountIds = members.map((member) => member.userAccountId);
  const accounts = await UserAccount.find({ _id: { $in: accountIds } }).select("email phoneE164").lean();
  const memberMap = new Map(members.map((member) => [String(member._id), member]));
  const accountMap = new Map(accounts.map((account) => [String(account._id), account]));
  const paymentIds = records.map((record) => record.paymentId).filter(Boolean);
  const payments = await Payment.find({ _id: { $in: paymentIds } }).select("status amountDuePaise amountCollectedPaise amountRefundedPaise currency channel").lean();
  const paymentMap = new Map(payments.map((payment) => [String(payment._id), payment]));
  const data = records.map((record) => {
    const member = memberMap.get(String(record.memberId));
    const account = member && accountMap.get(String(member.userAccountId));
    const payment = record.paymentId && paymentMap.get(String(record.paymentId));
    return registrationDto(record, {
      member: member
        ? {
            id: String(member._id),
            fullName: member.fullName,
            memberNumber: member.memberNumber,
            ...(account?.email ? { email: account.email } : {}),
            ...(account?.phoneE164 ? { phoneE164: account.phoneE164 } : {}),
          }
        : undefined,
      payment,
    });
  });
  return { data, pagination: paginationResult(page, limit, totalItems) };
}

export async function approveRegistration(registrationId, note, actorAccountId, actorRole, requestId) {
  return inTransaction(async (session) => {
    const registration = await Registration.findOne({ _id: registrationId, status: "pending" }).session(session);
    if (!registration) {
      const current = await Registration.findById(registrationId).session(session);
      if (!current) throw notFound("Registration was not found.");
      throw conflict("Only pending registrations can be approved.", "INVALID_STATE");
    }
    const now = new Date();
    registration.status = "approved";
    registration.decision = {
      decidedByUserAccountId: actorAccountId,
      decidedAt: now,
      reason: note || null,
      membershipId: null,
    };
    await registration.save({ session });

    const membership = await createForApprovedRegistration(
      registration,
      actorAccountId,
      actorRole,
      session,
      requestId,
    );
    await writeAudit({
      session,
      actorUserAccountId: actorAccountId,
      actorType: actorRole,
      action: "registration.approved",
      entityType: "Registration",
      entityId: registration._id,
      requestId,
      changes: [{ field: "status", before: "pending", after: "approved" }],
      metadata: { joiningDate: registration.joiningDate, membershipId: String(membership._id) },
    });
    const member = await Member.findById(registration.memberId).session(session);
    await enqueueWhatsAppNotification({
      memberId: member._id,
      eventType: "registration_approved",
      idempotencyKey: `whatsapp:registration:${registration._id}:approved`,
      parameters: [member.fullName, registration.planSnapshot.planName, registration.joiningDate],
      relatedRegistrationId: registration._id,
      relatedMembershipId: membership._id,
      session,
    });
    return {
      registration: { id: String(registration._id), status: registration.status },
      membership: {
        id: String(membership._id),
        status: membershipStatus(membership, gymToday(env.GYM_TIMEZONE)),
        startsOn: membership.startsOn,
        endsOn: membership.endsOn,
      },
    };
  });
}

export async function rejectRegistration(registrationId, reason, actorAccountId, actorRole, requestId) {
  return inTransaction(async (session) => {
    const registration = await Registration.findOne({ _id: registrationId, status: "pending" }).session(session);
    if (!registration) {
      const current = await Registration.findById(registrationId).session(session);
      if (!current) throw notFound("Registration was not found.");
      throw conflict("Only pending registrations can be rejected.", "INVALID_STATE");
    }
    registration.status = "rejected";
    registration.activeRequestKey = null;
    registration.decision = {
      decidedByUserAccountId: actorAccountId,
      decidedAt: new Date(),
      reason,
      membershipId: null,
    };
    await registration.save({ session });

    let payment = null;
    if (registration.paymentId) {
      payment = await Payment.findById(registration.paymentId).session(session);
      if (payment) {
        payment.isClosed = true;
        payment.closedAt = new Date();
        payment.closureReason = "Registration rejected";
        await payment.save({ session });
      }
    }
    await writeAudit({
      session,
      actorUserAccountId: actorAccountId,
      actorType: actorRole,
      action: "registration.rejected",
      entityType: "Registration",
      entityId: registration._id,
      requestId,
      changes: [{ field: "status", before: "pending", after: "rejected" }],
      metadata: { reason },
    });
    const member = await Member.findById(registration.memberId).session(session);
    await enqueueWhatsAppNotification({
      memberId: member._id,
      eventType: "registration_rejected",
      idempotencyKey: `whatsapp:registration:${registration._id}:rejected`,
      parameters: [member.fullName, registration.planSnapshot.planName, reason],
      relatedRegistrationId: registration._id,
      session,
    });
    return {
      registration: { id: String(registration._id), status: registration.status },
      membership: null,
      payment: payment ? { ...paymentDto(payment), isClosed: true } : null,
    };
  });
}
