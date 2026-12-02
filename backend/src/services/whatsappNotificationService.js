import { env } from "../config/env.js";
import { AuditLog } from "../models/AuditLog.js";
import { Member } from "../models/Member.js";
import { Notification } from "../models/Notification.js";
import { UserAccount } from "../models/UserAccount.js";
import { sendWhatsAppTemplate, templateForEvent, WhatsAppApiError } from "../integrations/whatsappCloudApi.js";
import { conflict, notFound, unavailable } from "../utils/errors.js";
import { getPagination, paginationResult, parseSort } from "../utils/pagination.js";
import { inTransaction } from "./transaction.js";

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = [60_000, 300_000, 900_000];
const notificationStatuses = ["queued", "skipped_no_consent", "sending", "sent", "delivered", "read", "failed"];

function notificationDto(notification) {
  return {
    id: String(notification._id),
    eventType: notification.eventType,
    templateName: notification.templateName,
    status: notification.status,
    attemptCount: notification.attemptCount,
    sentAt: notification.sentAt,
    deliveredAt: notification.deliveredAt,
    failureCode: notification.failureCode,
    createdAt: notification.createdAt,
  };
}

export async function enqueueWhatsAppNotification({
  memberId,
  eventType,
  idempotencyKey,
  parameters = [],
  relatedRegistrationId = null,
  relatedMembershipId = null,
  relatedPaymentId = null,
  session,
}) {
  const member = await Member.findById(memberId).session(session);
  if (!member) throw notFound("Notification recipient was not found.");
  const now = new Date();
  const consent = member.whatsappConsent || {};
  const optedIn = consent.status === "opted_in";
  const templateName = templateForEvent(eventType) || null;
  const notificationStatus = !optedIn
    ? "skipped_no_consent"
    : templateName
      ? "queued"
      : "failed";
  const failureCode = optedIn && !templateName ? "WHATSAPP_TEMPLATE_NOT_CONFIGURED" : null;
  const existing = await Notification.findOne({ idempotencyKey }).session(session);
  if (existing) return existing;

  const [notification] = await Notification.create([{
    memberId: member._id,
    userAccountId: member.userAccountId,
    eventType,
    channel: "whatsapp",
    templateName,
    templateLanguage: env.WHATSAPP_TEMPLATE_LANGUAGE,
    templateParameters: parameters.map((item) => String(item).slice(0, 1024)),
    status: notificationStatus,
    consentSnapshot: {
      status: consent.status || "not_given",
      source: consent.source || null,
      policyVersion: consent.policyVersion || null,
      checkedAt: now,
    },
    idempotencyKey,
    relatedRegistrationId,
    relatedMembershipId,
    relatedPaymentId,
    failureCode,
    nextAttemptAt: notificationStatus === "queued" ? now : null,
  }], { session });
  return notification;
}

export async function listNotifications(query) {
  const { page, limit, skip } = getPagination(query);
  const sort = parseSort(query.sort, ["createdAt"], { createdAt: -1 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.memberId) filter.memberId = query.memberId;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(`${query.from}T00:00:00.000Z`);
    if (query.to) filter.createdAt.$lte = new Date(`${query.to}T23:59:59.999Z`);
  }
  const [records, totalItems] = await Promise.all([
    Notification.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);
  return {
    data: records.map(notificationDto),
    pagination: paginationResult(page, limit, totalItems),
  };
}

export async function retryNotification(notificationId, { reason }, actorAccountId, idempotencyKey, requestId) {
  return inTransaction(async (session) => {
    const notification = await Notification.findById(notificationId).session(session);
    if (!notification) throw notFound("Notification was not found.");
    const prior = notification.retryRequests.find((item) => item.idempotencyKey === idempotencyKey);
    if (prior) {
      if ((prior.reason || null) !== (reason || null)) {
        throw conflict("Idempotency key was already used with a different retry request.", "IDEMPOTENCY_KEY_REUSED");
      }
      return { ...notificationDto(notification), replayed: true };
    }
    if (notification.status !== "failed" || notification.attemptCount >= MAX_ATTEMPTS) {
      throw conflict("Only failed notifications below the attempt limit can be retried.", "INVALID_STATE");
    }
    const member = await Member.findById(notification.memberId).session(session);
    if (!member || member.whatsappConsent?.status !== "opted_in") {
      throw conflict("The recipient has not currently opted in to WhatsApp messages.", "INVALID_STATE");
    }
    const templateName = templateForEvent(notification.eventType);
    if (!templateName) throw unavailable("The approved WhatsApp template is not configured.");

    notification.status = "queued";
    notification.templateName = templateName;
    notification.templateLanguage = env.WHATSAPP_TEMPLATE_LANGUAGE;
    notification.failureCode = null;
    notification.nextAttemptAt = new Date();
    notification.retryRequests.push({
      idempotencyKey,
      reason: reason || null,
      requestedByUserAccountId: actorAccountId,
      requestedAt: new Date(),
    });
    await notification.save({ session });
    await AuditLog.create([{
      actorUserAccountId: actorAccountId,
      actorType: "admin",
      action: "notification.retry_requested",
      entityType: "Notification",
      entityId: notification._id,
      requestId,
      changes: [{ field: "status", before: "failed", after: "queued" }],
      metadata: { reason: reason || null },
    }], { session });
    return { ...notificationDto(notification), replayed: false };
  });
}

function retryAt(attemptCount, now) {
  const delay = RETRY_DELAY_MS[Math.min(attemptCount - 1, RETRY_DELAY_MS.length - 1)];
  return new Date(now.getTime() + delay);
}

async function updateDispatchResult(notificationId, changes) {
  await Notification.updateOne(
    { _id: notificationId, status: "sending" },
    { $set: changes },
  );
}

export async function dispatchNotification(notificationId, { send = sendWhatsAppTemplate } = {}) {
  const now = new Date();
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      status: "queued",
      $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
    },
    {
      $set: { status: "sending", lastAttemptAt: now, nextAttemptAt: null },
      $inc: { attemptCount: 1 },
    },
    { new: true },
  );
  if (!notification) return false;

  const member = await Member.findById(notification.memberId).select("whatsappConsent userAccountId").lean();
  if (!member || member.whatsappConsent?.status !== "opted_in") {
    await updateDispatchResult(notification._id, {
      status: "skipped_no_consent",
      failureCode: null,
      consentSnapshot: {
        status: member?.whatsappConsent?.status || "not_given",
        source: member?.whatsappConsent?.source || null,
        policyVersion: member?.whatsappConsent?.policyVersion || null,
        checkedAt: new Date(),
      },
    });
    return true;
  }

  const account = await UserAccount.findById(member.userAccountId).select("phoneE164").lean();
  if (!account?.phoneE164) {
    await updateDispatchResult(notification._id, { status: "failed", failureCode: "RECIPIENT_PHONE_MISSING" });
    return true;
  }

  try {
    const result = await send({
      recipient: account.phoneE164,
      templateName: notification.templateName,
      language: notification.templateLanguage,
      parameters: notification.templateParameters,
    });
    await updateDispatchResult(notification._id, {
      status: "sent",
      providerMessageId: result.messageId,
      sentAt: new Date(),
      failureCode: null,
    });
  } catch (error) {
    const retryable = error instanceof WhatsAppApiError && error.retryable;
    const shouldRetry = retryable && notification.attemptCount < MAX_ATTEMPTS;
    const failureCode = error instanceof WhatsAppApiError
      ? error.providerCode
      : "WHATSAPP_DELIVERY_UNKNOWN";
    await updateDispatchResult(notification._id, {
      status: shouldRetry ? "queued" : "failed",
      nextAttemptAt: shouldRetry ? retryAt(notification.attemptCount, new Date()) : null,
      failureCode,
    });
  }
  return true;
}

export async function dispatchQueuedNotifications(batchSize = 20) {
  const candidates = await Notification.find({
    status: "queued",
    $or: [{ nextAttemptAt: null }, { nextAttemptAt: { $lte: new Date() } }],
  }).select("_id").sort({ createdAt: 1 }).limit(batchSize).lean();
  for (const candidate of candidates) {
    try {
      await dispatchNotification(candidate._id);
    } catch (error) {
      console.error(JSON.stringify({
        level: "error",
        code: error?.code || "WHATSAPP_DISPATCH_FAILED",
      }));
    }
  }
}

export function startWhatsAppWorker({ intervalMs = 5000 } = {}) {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await dispatchQueuedNotifications();
    } catch (error) {
      console.error(JSON.stringify({
        level: "error",
        code: error?.code || "WHATSAPP_WORKER_FAILED",
      }));
    } finally {
      running = false;
    }
  };
  const timer = setInterval(() => void tick(), intervalMs);
  timer.unref();
  void tick();
  return () => clearInterval(timer);
}

export function isNotificationStatus(value) {
  return notificationStatuses.includes(value);
}
