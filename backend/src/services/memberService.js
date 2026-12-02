import { Admin } from "../models/Admin.js";
import { AuditLog } from "../models/AuditLog.js";
import { Member } from "../models/Member.js";
import { Membership } from "../models/Membership.js";
import { Payment } from "../models/Payment.js";
import { UserAccount } from "../models/UserAccount.js";
import { AppError, notFound } from "../utils/errors.js";
import { getPagination, paginationResult, parseSort } from "../utils/pagination.js";
import { memberDto, membershipDto, paymentDto } from "../utils/dto.js";
import { writeAudit } from "./auditService.js";
import { inTransaction } from "./transaction.js";

function escapedRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function enrichedMember(member, account) {
  return {
    ...memberDto(member),
    ...(account?.email ? { email: account.email } : {}),
    ...(account?.phoneE164 ? { phoneE164: account.phoneE164 } : {}),
  };
}

export async function getMyProfile(memberId) {
  const member = await Member.findById(memberId).lean();
  if (!member) throw notFound("Member profile was not found.");
  const account = await UserAccount.findById(member.userAccountId).select("email phoneE164").lean();
  return enrichedMember(member, account);
}

export async function updateMyProfile(memberId, input, requestId) {
  await inTransaction(async (session) => {
    const member = await Member.findById(memberId).session(session);
    if (!member) throw notFound("Member profile was not found.");
    const changes = [];
    for (const field of ["fullName", "address"]) {
      if (Object.hasOwn(input, field)) {
        member[field] = input[field];
        changes.push({ field });
      }
    }
    await member.save({ session });
    await writeAudit({
      session,
      actorUserAccountId: member.userAccountId,
      actorType: "member",
      action: "member.profile_updated",
      entityType: "Member",
      entityId: member._id,
      requestId,
      changes,
      metadata: {},
    });
  });
  return getMyProfile(memberId);
}

export async function setWhatsappConsent(memberId, accountId, input, requestId) {
  await inTransaction(async (session) => {
    const member = await Member.findById(memberId).session(session);
    if (!member) throw notFound("Member profile was not found.");
    const now = new Date();
    const source = "member_settings";
    const previous = member.whatsappConsent.status;
    member.whatsappConsent.status = input.status;
    member.whatsappConsent.source = source;
    member.whatsappConsent.policyVersion = input.status === "opted_in" ? input.policyVersion : member.whatsappConsent.policyVersion;
    member.whatsappConsent.updatedAt = now;
    member.whatsappConsent.history.push({
      status: input.status,
      source,
      policyVersion: input.status === "opted_in" ? input.policyVersion : null,
      changedAt: now,
      recordedByUserAccountId: accountId,
    });
    await member.save({ session });
    await writeAudit({
      session,
      actorUserAccountId: accountId,
      actorType: "member",
      action: "member.whatsapp_consent_changed",
      entityType: "Member",
      entityId: member._id,
      requestId,
      changes: [{ field: "whatsappConsent.status", before: previous, after: input.status }],
      metadata: { source },
    });
  });
  const current = await Member.findById(memberId).select("whatsappConsent").lean();
  return { status: current.whatsappConsent.status, updatedAt: current.whatsappConsent.updatedAt };
}

export async function listMembers(query) {
  const { page, limit, skip } = getPagination(query);
  const sort = parseSort(query.sort, ["fullName", "joinedAt"], { fullName: 1 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.q) {
    const regex = new RegExp(escapedRegex(query.q), "i");
    const matchingAccounts = await UserAccount.find({
      $or: [{ email: regex }, { phoneE164: regex }],
    }).select("_id").lean();
    filter.$or = [
      { fullName: regex },
      { memberNumber: regex },
      ...(matchingAccounts.length ? [{ userAccountId: { $in: matchingAccounts.map((account) => account._id) } }] : []),
    ];
  }
  const [records, totalItems] = await Promise.all([
    Member.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Member.countDocuments(filter),
  ]);
  const accounts = await UserAccount.find({ _id: { $in: records.map((member) => member.userAccountId) } })
    .select("email phoneE164").lean();
  const accountMap = new Map(accounts.map((account) => [String(account._id), account]));
  return {
    data: records.map((member) => enrichedMember(member, accountMap.get(String(member.userAccountId)))),
    pagination: paginationResult(page, limit, totalItems),
  };
}

export async function getMemberDetail(memberId) {
  const member = await Member.findById(memberId).lean();
  if (!member) throw notFound("Member was not found.");
  const [account, memberships, payments] = await Promise.all([
    UserAccount.findById(member.userAccountId).select("email phoneE164").lean(),
    Membership.find({ memberId }).sort({ startsOn: -1 }).limit(10).lean(),
    Payment.find({ memberId }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);
  return {
    ...enrichedMember(member, account),
    whatsappConsent: {
      status: member.whatsappConsent?.status || "not_given",
      updatedAt: member.whatsappConsent?.updatedAt || null,
    },
    memberships: memberships.map(membershipDto),
    payments: payments.map(paymentDto),
  };
}

export async function updateMember(memberId, input, actorAccountId, actorRole, requestId) {
  await inTransaction(async (session) => {
    const member = await Member.findById(memberId).session(session);
    if (!member) throw notFound("Member was not found.");
    const changes = [];
    if (input.fullName && input.fullName !== member.fullName) {
      changes.push({ field: "fullName", before: member.fullName, after: input.fullName });
      member.fullName = input.fullName;
    }
    if (input.status && input.status !== member.status) {
      changes.push({ field: "status", before: member.status, after: input.status });
      member.status = input.status;
    }
    if (Object.hasOwn(input, "address")) {
      changes.push({ field: "address" });
      member.address = input.address;
    }
    await member.save({ session });
    await writeAudit({
      session,
      actorUserAccountId: actorAccountId,
      actorType: actorRole,
      action: "member.profile_corrected",
      entityType: "Member",
      entityId: member._id,
      requestId,
      changes,
      metadata: {},
    });
  });
  return getMemberDetail(memberId);
}

export async function adminProfileForAccount(accountId) {
  const admin = await Admin.findOne({ userAccountId: accountId }).select("displayName jobTitle status").lean();
  if (!admin) throw new AppError(403, "PROFILE_DISABLED", "Staff profile is unavailable.");
  return { id: String(admin._id), fullName: admin.displayName, jobTitle: admin.jobTitle, status: admin.status };
}
