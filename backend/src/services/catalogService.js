import { env } from "../config/env.js";
import { MembershipPlan } from "../models/MembershipPlan.js";
import { AppError, conflict, notFound } from "../utils/errors.js";
import { getPagination, paginationResult, parseSort } from "../utils/pagination.js";
import { planDto } from "../utils/dto.js";
import { writeAudit } from "./auditService.js";
import { inTransaction } from "./transaction.js";

function escapedRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function publicGym() {
  return {
    name: env.GYM_PUBLIC_NAME,
    description: env.GYM_PUBLIC_DESCRIPTION,
    timezone: env.GYM_TIMEZONE,
    contact: {
      ...(env.GYM_CONTACT_PHONE ? { phone: env.GYM_CONTACT_PHONE } : {}),
      ...(env.GYM_CONTACT_EMAIL ? { email: env.GYM_CONTACT_EMAIL } : {}),
    },
  };
}

export async function listPublicPlans(query) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const sort = parseSort(query.sort, ["name", "pricePaise", "durationDays"], { pricePaise: 1 });
  const filter = { isPublished: true, isArchived: false };
  if (query.q) filter.name = { $regex: escapedRegex(query.q), $options: "i" };
  const [records, totalItems] = await Promise.all([
    MembershipPlan.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    MembershipPlan.countDocuments(filter),
  ]);
  return { data: records.map(planDto), pagination: paginationResult(page, limit, totalItems) };
}

export async function getPublicPlan(planId) {
  const plan = await MembershipPlan.findOne({ _id: planId, isPublished: true, isArchived: false }).lean();
  if (!plan) throw notFound("Published membership plan was not found.");
  return planDto(plan);
}

export async function listAdminPlans(query) {
  const { page, limit, skip } = getPagination(query);
  const sort = parseSort(query.sort, ["name", "pricePaise", "durationDays"], { name: 1 });
  const filter = {};
  if (query.q) filter.name = { $regex: escapedRegex(query.q), $options: "i" };
  if (query.isPublished !== undefined) filter.isPublished = query.isPublished === "true";
  if (query.isArchived !== undefined) filter.isArchived = query.isArchived === "true";
  const [records, totalItems] = await Promise.all([
    MembershipPlan.find(filter).collation({ locale: "en", strength: 2 }).sort(sort).skip(skip).limit(limit).lean(),
    MembershipPlan.countDocuments(filter),
  ]);
  return { data: records.map(planDto), pagination: paginationResult(page, limit, totalItems) };
}

export async function createPlan(input, actorAccountId, requestId) {
  try {
    const plan = await inTransaction(async (session) => {
      const [created] = await MembershipPlan.create([{
        ...input,
        createdByUserAccountId: actorAccountId,
        updatedByUserAccountId: actorAccountId,
      }], { session });
      await writeAudit({
        session,
        actorUserAccountId: actorAccountId,
        actorType: "admin",
        action: "membership_plan.created",
        entityType: "MembershipPlan",
        entityId: created._id,
        requestId,
        metadata: { name: created.name, durationDays: created.durationDays, pricePaise: created.pricePaise },
      });
      return created;
    });
    return planDto(plan);
  } catch (error) {
    if (error?.code === 11000) throw conflict("A membership plan with this name already exists.", "PLAN_NAME_EXISTS");
    throw error;
  }
}

export async function updatePlan(planId, input, actorAccountId, requestId) {
  try {
    return await inTransaction(async (session) => {
      const plan = await MembershipPlan.findById(planId).session(session);
      if (!plan) throw notFound("Membership plan was not found.");
      if (plan.isArchived) throw conflict("Archived plans cannot be edited.", "INVALID_STATE");
      const changes = [];
      for (const [field, value] of Object.entries(input)) {
        if (plan[field] !== value) {
          changes.push({ field, before: plan[field], after: value });
          plan[field] = value;
        }
      }
      plan.updatedByUserAccountId = actorAccountId;
      await plan.save({ session });
      await writeAudit({
        session,
        actorUserAccountId: actorAccountId,
        actorType: "admin",
        action: "membership_plan.updated",
        entityType: "MembershipPlan",
        entityId: plan._id,
        requestId,
        changes,
        metadata: {},
      });
      return planDto(plan);
    });
  } catch (error) {
    if (error?.code === 11000) throw conflict("A membership plan with this name already exists.", "PLAN_NAME_EXISTS");
    throw error;
  }
}

export async function archivePlan(planId, actorAccountId, requestId) {
  return inTransaction(async (session) => {
    const plan = await MembershipPlan.findById(planId).session(session);
    if (!plan) throw notFound("Membership plan was not found.");
    if (!plan.isArchived) {
      plan.isArchived = true;
      plan.isPublished = false;
      plan.updatedByUserAccountId = actorAccountId;
      await plan.save({ session });
      await writeAudit({
        session,
        actorUserAccountId: actorAccountId,
        actorType: "admin",
        action: "membership_plan.archived",
        entityType: "MembershipPlan",
        entityId: plan._id,
        requestId,
        changes: [{ field: "isArchived", before: false, after: true }],
        metadata: {},
      });
    }
    return { id: String(plan._id), isArchived: plan.isArchived, isPublished: plan.isPublished };
  });
}

export function validatePublicLocale(locale) {
  if (locale && !["en", "en-IN"].includes(locale)) {
    throw new AppError(400, "INVALID_QUERY", "Locale is not supported.");
  }
}
