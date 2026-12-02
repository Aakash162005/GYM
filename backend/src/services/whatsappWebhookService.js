import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { AuditLog } from "../models/AuditLog.js";
import { Notification } from "../models/Notification.js";
import { AppError, unavailable } from "../utils/errors.js";
import { inTransaction } from "./transaction.js";

const deliveryRank = { sent: 1, delivered: 2, read: 3 };

function constantTimeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyWhatsAppChallenge(query) {
  if (!query["hub.mode"] || !query["hub.verify_token"] || !query["hub.challenge"]) {
    throw new AppError(400, "INVALID_WEBHOOK", "Webhook verification parameters are required.");
  }
  if (!env.WHATSAPP_VERIFY_TOKEN) {
    throw unavailable("WhatsApp webhook verification is not configured.");
  }
  if (
    query["hub.mode"] !== "subscribe" ||
    !constantTimeEqual(query["hub.verify_token"], env.WHATSAPP_VERIFY_TOKEN)
  ) {
    throw new AppError(403, "INVALID_WEBHOOK", "Webhook verification token is invalid.");
  }
  return query["hub.challenge"];
}

export function verifyWhatsAppSignature(rawBody, signature) {
  if (!env.WHATSAPP_APP_SECRET) throw unavailable("WhatsApp webhook signature verification is not configured.");
  if (!Buffer.isBuffer(rawBody) || typeof signature !== "string" || !signature.startsWith("sha256=")) {
    throw new AppError(400, "INVALID_WEBHOOK", "Webhook body or signature is missing.");
  }
  const expected = createHmac("sha256", env.WHATSAPP_APP_SECRET).update(rawBody).digest("hex");
  if (!constantTimeEqual(signature.slice("sha256=".length), expected)) {
    throw new AppError(400, "INVALID_SIGNATURE", "WhatsApp webhook signature is invalid.");
  }
}

function extractStatuses(payload) {
  const statuses = [];
  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      for (const status of change.value?.statuses || []) statuses.push(status);
    }
  }
  return statuses;
}

function statusEventKey(status) {
  const errors = (status.errors || [])
    .map((item) => String(item.code || ""))
    .join(",");
  return createHash("sha256")
    .update(`${status.id}|${status.status}|${status.timestamp || ""}|${errors}`)
    .digest("hex");
}

function safeFailureCode(status) {
  const code = status.errors?.[0]?.code;
  return Number.isInteger(Number(code)) ? `META_DELIVERY_ERROR_${Number(code)}` : "META_DELIVERY_FAILED";
}

function applyDeliveryState(notification, status) {
  const currentRank = deliveryRank[notification.status] || 0;
  const nextRank = deliveryRank[status.status] || 0;
  if (nextRank > currentRank) {
    notification.status = status.status;
    notification.failureCode = null;
    if (status.status === "delivered" && status.timestamp) {
      notification.deliveredAt = new Date(Number(status.timestamp) * 1000);
    }
    return true;
  }
  if (status.status === "failed" && currentRank < deliveryRank.delivered) {
    notification.status = "failed";
    notification.failureCode = safeFailureCode(status);
    return true;
  }
  return false;
}

async function persistStatus(status, requestId) {
  if (
    typeof status.id !== "string" ||
    !status.id ||
    !["sent", "delivered", "read", "failed"].includes(status.status)
  ) return;

  const eventKey = statusEventKey(status);
  await inTransaction(async (session) => {
    const notification = await Notification.findOne({ providerMessageId: status.id }).session(session);
    if (!notification || notification.providerEventKeys.includes(eventKey)) return;
    notification.providerEventKeys.push(eventKey);
    const changed = applyDeliveryState(notification, status);
    await notification.save({ session });
    if (changed) {
      await AuditLog.create([{
        actorType: "provider",
        action: `notification.${status.status}`,
        entityType: "Notification",
        entityId: notification._id,
        requestId,
        changes: [{ field: "status", after: notification.status }],
        metadata: { providerMessageId: status.id },
      }], { session });
    }
  });
}

export async function processWhatsAppWebhook(rawBody, signature, requestId) {
  verifyWhatsAppSignature(rawBody, signature);
  let payload;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new AppError(400, "INVALID_WEBHOOK", "Webhook payload is not valid JSON.");
  }
  if (payload?.object !== "whatsapp_business_account" || !Array.isArray(payload.entry)) {
    throw new AppError(400, "INVALID_WEBHOOK", "Webhook payload shape is not supported.");
  }
  for (const status of extractStatuses(payload)) {
    await persistStatus(status, requestId);
  }
  return { received: true };
}
