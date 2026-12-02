import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { AuditLog } from "../models/AuditLog.js";
import { Member } from "../models/Member.js";
import { Payment } from "../models/Payment.js";
import { Registration } from "../models/Registration.js";
import { UserAccount } from "../models/UserAccount.js";
import { createProviderOrder, createProviderRefund } from "../integrations/razorpay.js";
import { gymToday, paymentStatus } from "../utils/date.js";
import { idOf, paymentDto } from "../utils/dto.js";
import { AppError, conflict, notFound, unavailable, validationError } from "../utils/errors.js";
import { getPagination, paginationResult, parseSort } from "../utils/pagination.js";
import { writeAudit } from "./auditService.js";
import { inTransaction } from "./transaction.js";
import { enqueueWhatsAppNotification } from "./whatsappNotificationService.js";

function idempotencyReceipt(key) {
  return createHash("sha256").update(key).digest("hex").slice(0, 40);
}

function getTransaction(payment, key) {
  return payment.transactions.find((transaction) => transaction.idempotencyKey === key);
}

function sameRequest(transaction, values) {
  return transaction.kind === values.kind &&
    transaction.amountPaise === values.amountPaise &&
    transaction.method === values.method &&
    (transaction.receiptNumber || null) === (values.receiptNumber || null);
}

function calculate(payment) {
  return paymentStatus(payment, gymToday(env.GYM_TIMEZONE));
}

function updatePaymentTotals(payment) {
  const result = calculate(payment);
  payment.amountCollectedPaise = result.collected;
  payment.amountRefundedPaise = result.refunded;
  payment.status = result.status;
  return result;
}

function formatPaise(amountPaise) {
  return `${Math.floor(amountPaise / 100)}.${String(amountPaise % 100).padStart(2, "0")}`;
}

export async function createOrder(registrationId, memberId, idempotencyKey) {
  const registration = await Registration.findOne({ _id: registrationId, memberId });
  if (!registration) throw notFound("Registration was not found.");
  if (registration.paymentPreference !== "online" || registration.status === "rejected" || !registration.paymentId) {
    throw conflict("This registration is not eligible for online payment.", "INVALID_STATE");
  }

  const reserve = await inTransaction(async (session) => {
    const payment = await Payment.findOne({
      _id: registration.paymentId,
      memberId,
      channel: "online",
      isClosed: false,
    }).session(session);
    if (!payment) throw conflict("Payment obligation is closed or unavailable.", "INVALID_STATE");
    const existing = getTransaction(payment, idempotencyKey);
    if (existing) {
      if (existing.kind !== "collection" || existing.method !== "razorpay") {
        throw conflict("Idempotency key was already used with different payment details.", "IDEMPOTENCY_KEY_REUSED");
      }
      if (existing.providerOrderId) {
        return { payment, amountPaise: existing.amountPaise, orderId: existing.providerOrderId, replayed: true };
      }
      if (existing.state === "failed") {
        throw conflict("This order attempt failed. Use a new Idempotency-Key to retry.", "INVALID_STATE");
      }
      throw conflict("An order attempt already exists for this key. Start a new order attempt.", "IDEMPOTENCY_IN_PROGRESS");
    }

    const settlement = calculate(payment);
    const reservedPaise = payment.transactions
      .filter((transaction) =>
        transaction.kind === "collection" &&
        transaction.method === "razorpay" &&
        transaction.state === "initiated",
      )
      .reduce((total, transaction) => total + transaction.amountPaise, 0);
    const amountPaise = payment.amountDuePaise - settlement.netPaid - reservedPaise;
    if (amountPaise <= 0) {
      throw conflict(
        settlement.netPaid >= payment.amountDuePaise
          ? "Payment obligation is already fully settled."
          : "The remaining balance is reserved by another payment attempt.",
        "INVALID_STATE",
      );
    }

    const transaction = payment.transactions.create({
      kind: "collection",
      state: "initiated",
      amountPaise,
      method: "razorpay",
      provider: "razorpay",
      idempotencyKey,
      occurredAt: new Date(),
    });
    payment.transactions.push(transaction);
    await payment.save({ session });
    return { payment, amountPaise, transactionId: transaction._id, replayed: false };
  });

  if (reserve.replayed) {
    return {
      orderId: reserve.orderId,
      paymentId: String(reserve.payment._id),
      amountPaise: reserve.amountPaise,
      currency: reserve.payment.currency,
      keyId: env.RAZORPAY_KEY_ID,
    };
  }

  let order;
  try {
    order = await createProviderOrder({
      amountPaise: reserve.amountPaise,
      currency: reserve.payment.currency,
      receipt: idempotencyReceipt(idempotencyKey),
      notes: {
        paymentId: String(reserve.payment._id),
        registrationId: String(registration._id),
      },
    });
  } catch (error) {
    await Payment.updateOne(
      { _id: reserve.payment._id, "transactions._id": reserve.transactionId },
      { $set: { "transactions.$.state": "failed", "transactions.$.failureCode": "ORDER_CREATION_FAILED" } },
    );
    throw error;
  }

  await inTransaction(async (session) => {
    const payment = await Payment.findById(reserve.payment._id).session(session);
    const transaction = payment?.transactions.id(reserve.transactionId);
    if (!payment || !transaction || transaction.state !== "initiated") {
      throw conflict("Payment order reservation changed before it could be saved.", "INVALID_STATE");
    }
    transaction.providerOrderId = order.id;
    if (!payment.providerOrderIds.includes(order.id)) payment.providerOrderIds.push(order.id);
    await payment.save({ session });
  });

  return {
    orderId: order.id,
    paymentId: String(reserve.payment._id),
    amountPaise: reserve.amountPaise,
    currency: reserve.payment.currency,
    keyId: env.RAZORPAY_KEY_ID,
  };
}

export async function recordOfflineCollection(paymentId, input, actor, idempotencyKey, requestId) {
  return inTransaction(async (session) => {
    const payment = await Payment.findById(paymentId).session(session);
    if (!payment) throw notFound("Payment was not found.");
    if (payment.channel !== "offline" || payment.isClosed) {
      throw conflict("This payment cannot accept an offline collection.", "INVALID_STATE");
    }
    const prior = getTransaction(payment, idempotencyKey);
    if (prior) {
      if (!sameRequest(prior, input)) {
        throw conflict("Idempotency key was already used with different collection details.", "IDEMPOTENCY_KEY_REUSED");
      }
      return {
        payment: paymentDto(payment),
        transaction: {
          id: String(prior._id),
          state: prior.state,
          method: prior.method,
          amountPaise: prior.amountPaise,
        },
        replayed: true,
      };
    }

    const collected = payment.transactions
      .filter((item) => item.kind === "collection" && item.state === "succeeded")
      .reduce((total, item) => total + item.amountPaise, 0);
    if (input.amountPaise > payment.amountDuePaise - collected) {
      throw validationError([{ field: "amountPaise", message: "Collection exceeds the remaining amount due." }]);
    }

    const transaction = payment.transactions.create({
      kind: "collection",
      state: "succeeded",
      amountPaise: input.amountPaise,
      method: input.method,
      provider: "manual",
      idempotencyKey,
      receiptNumber: input.receiptNumber || null,
      recordedByUserAccountId: actor.accountId,
      occurredAt: new Date(),
    });
    payment.transactions.push(transaction);
    const beforeStatus = payment.status;
    updatePaymentTotals(payment);
    await payment.save({ session });
    await writeAudit({
      session,
      actorUserAccountId: actor.accountId,
      actorType: actor.role,
      action: "payment.offline_recorded",
      entityType: "Payment",
      entityId: payment._id,
      requestId,
      changes: [{ field: "status", before: beforeStatus, after: payment.status }],
      metadata: { transactionId: String(transaction._id), amountPaise: input.amountPaise, method: input.method },
    });
    const member = await Member.findById(payment.memberId).session(session);
    await enqueueWhatsAppNotification({
      memberId: member._id,
      eventType: "payment_receipt",
      idempotencyKey: `whatsapp:payment:${payment._id}:receipt:${transaction._id}`,
      parameters: [member.fullName, formatPaise(input.amountPaise), input.method],
      relatedPaymentId: payment._id,
      session,
    });
    return {
      payment: paymentDto(payment),
      transaction: {
        id: String(transaction._id),
        state: transaction.state,
        method: transaction.method,
        amountPaise: transaction.amountPaise,
      },
      replayed: false,
    };
  });
}

export async function initiateRefund(paymentId, input, actor, idempotencyKey, requestId) {
  const reservation = await inTransaction(async (session) => {
    const payment = await Payment.findById(paymentId).session(session);
    if (!payment) throw notFound("Payment was not found.");
    const existing = getTransaction(payment, idempotencyKey);
    if (existing) {
      if (
        existing.kind !== "refund" ||
        existing.amountPaise !== input.amountPaise ||
        existing.reason !== input.reason
      ) {
        throw conflict("Idempotency key was already used with different refund details.", "IDEMPOTENCY_KEY_REUSED");
      }
      if (existing.providerRefundId) return { replayed: true, payment, transaction: existing };
      throw conflict("A refund attempt already exists for this key. Use a new key to retry.", "IDEMPOTENCY_IN_PROGRESS");
    }
    if (payment.channel !== "online") {
      throw conflict("Automated refunds are available only for Razorpay payments.", "INVALID_STATE");
    }
    const availableRefund = payment.amountCollectedPaise - payment.amountRefundedPaise;
    if (input.amountPaise > availableRefund) {
      throw validationError([{ field: "amountPaise", message: "Refund exceeds the verified refundable balance." }]);
    }
    const capture = payment.transactions.find(
      (item) => item.kind === "collection" && item.state === "succeeded" && item.providerPaymentId,
    );
    if (!capture) throw conflict("No verified Razorpay capture is available to refund.", "INVALID_STATE");

    const transaction = payment.transactions.create({
      kind: "refund",
      state: "initiated",
      amountPaise: input.amountPaise,
      method: "razorpay",
      provider: "razorpay",
      providerPaymentId: capture.providerPaymentId,
      idempotencyKey,
      reason: input.reason,
      recordedByUserAccountId: actor.accountId,
      occurredAt: new Date(),
    });
    payment.transactions.push(transaction);
    await payment.save({ session });
    return {
      replayed: false,
      paymentId: payment._id,
      transactionId: transaction._id,
      providerPaymentId: capture.providerPaymentId,
    };
  });

  if (reservation.replayed) {
    return {
      paymentId: String(reservation.payment._id),
      status: reservation.payment.status,
      refund: {
        transactionId: String(reservation.transaction._id),
        state: reservation.transaction.state,
        amountPaise: reservation.transaction.amountPaise,
      },
    };
  }

  let refund;
  try {
    refund = await createProviderRefund(
      reservation.providerPaymentId,
      input.amountPaise,
      idempotencyReceipt(idempotencyKey),
    );
  } catch (error) {
    await Payment.updateOne(
      { _id: paymentId, "transactions._id": reservation.transactionId },
      {
        $set: {
          "transactions.$.state": "failed",
          "transactions.$.failureCode": "REFUND_CREATION_FAILED",
        },
      },
    );
    throw error;
  }

  const result = await inTransaction(async (session) => {
    const payment = await Payment.findById(paymentId).session(session);
    const transaction = payment?.transactions.id(reservation.transactionId);
    if (!payment || !transaction) throw notFound("Refund attempt was not found.");
    transaction.providerRefundId = refund.id;
    if (refund.status === "processed") transaction.state = "succeeded";
    updatePaymentTotals(payment);
    await payment.save({ session });
    await writeAudit({
      session,
      actorUserAccountId: actor.accountId,
      actorType: actor.role,
      action: "payment.refund_initiated",
      entityType: "Payment",
      entityId: payment._id,
      requestId,
      changes: [],
      metadata: { transactionId: String(transaction._id), amountPaise: input.amountPaise, reason: input.reason },
    });
    return { payment, transaction };
  });
  return {
    paymentId: String(paymentId),
    status: result.payment.status,
    refund: {
      transactionId: String(result.transaction._id),
      state: result.transaction.state,
      amountPaise: result.transaction.amountPaise,
    },
  };
}

export async function listMemberPayments(memberId, query) {
  return listPayments({ ...query, memberId }, false);
}

export async function listAdminPayments(query) {
  return listPayments(query, true);
}

async function listPayments(query, includeMember) {
  const { page, limit, skip } = getPagination(query);
  const sort = parseSort(query.sort, ["createdAt", "dueOn"], { createdAt: -1 });
  const filter = {};
  if (query.memberId) filter.memberId = query.memberId;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(`${query.from}T00:00:00.000Z`);
    if (query.to) filter.createdAt.$lte = new Date(`${query.to}T23:59:59.999Z`);
  }
  const candidates = await Payment.find(filter).sort(sort).lean();
  const today = gymToday(env.GYM_TIMEZONE);
  const evaluated = candidates.map((payment) => ({
    ...payment,
    ...(() => {
      const state = paymentStatus(payment, today);
      return {
        status: state.status,
        amountCollectedPaise: state.collected,
        amountRefundedPaise: state.refunded,
      };
    })(),
  }));
  const filtered = query.status ? evaluated.filter((payment) => payment.status === query.status) : evaluated;
  const records = filtered.slice(skip, skip + limit);
  const data = records.map((payment) => ({
    ...paymentDto(payment),
    ...(includeMember ? { member: undefined } : {}),
  }));
  return { data, pagination: paginationResult(page, limit, filtered.length) };
}

export function verifyRazorpayWebhook(rawBody, signature) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) throw unavailable("Razorpay webhook verification is not configured.");
  if (!Buffer.isBuffer(rawBody) || !signature) {
    throw new AppError(400, "INVALID_WEBHOOK", "Webhook body or signature is missing.");
  }
  const expected = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length || !timingSafeEqual(providedBuffer, expectedBuffer)) {
    throw new AppError(400, "INVALID_SIGNATURE", "Webhook signature is invalid.");
  }
}

export async function processRazorpayWebhook(rawBody, signature, eventId, requestId) {
  verifyRazorpayWebhook(rawBody, signature);
  if (!eventId || eventId.length > 200) throw new AppError(400, "INVALID_WEBHOOK", "Webhook event ID is required.");
  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new AppError(400, "INVALID_WEBHOOK", "Webhook payload is not valid JSON.");
  }

  const eventType = event?.event;
  if (!["payment.captured", "payment.failed", "refund.processed", "refund.failed"].includes(eventType)) {
    throw new AppError(400, "INVALID_WEBHOOK", "Webhook event type is not supported.");
  }
  const entity = eventType.startsWith("refund.")
    ? event?.payload?.refund?.entity
    : event?.payload?.payment?.entity;
  if (!entity) throw new AppError(400, "INVALID_WEBHOOK", "Webhook payload is missing the event entity.");

  return inTransaction(async (session) => {
    const duplicate = await Payment.exists({ "transactions.providerEventIds": eventId }).session(session);
    if (duplicate) return { received: true, replayed: true };

    let payment;
    if (eventType.startsWith("refund.")) {
      payment = await Payment.findOne({
        "transactions.providerRefundId": entity.id,
      }).session(session);
    } else {
      payment = await Payment.findOne({
        providerOrderIds: entity.order_id,
      }).session(session);
    }
    if (!payment) throw notFound("Payment for this provider event was not found.");

    const eventTime = entity.created_at ? new Date(entity.created_at * 1000) : new Date();
    let capturedNow = false;
    if (eventType === "payment.captured") {
      if (!Number.isSafeInteger(entity.amount) || entity.amount < 1 || entity.currency !== payment.currency) {
        throw new AppError(400, "INVALID_WEBHOOK", "Captured amount or currency is invalid.");
      }
      let transaction = payment.transactions.find(
        (item) => item.kind === "collection" && item.providerOrderId === entity.order_id,
      );
      if (!transaction) {
        throw notFound("Payment order reservation for this provider event was not found.");
      }
      if (entity.amount !== transaction.amountPaise) {
        throw new AppError(400, "INVALID_WEBHOOK", "Captured amount does not match the reserved order amount.");
      }
      capturedNow = transaction.state !== "succeeded";
      if (transaction.state !== "succeeded") {
        transaction.state = "succeeded";
        transaction.amountPaise = entity.amount;
        transaction.providerPaymentId = entity.id;
        transaction.occurredAt = eventTime;
      } else if (transaction.providerPaymentId !== entity.id) {
        throw conflict("Provider order has already been captured by another payment.", "INVALID_STATE");
      }
      if (!transaction.providerEventIds.includes(eventId)) transaction.providerEventIds.push(eventId);
      if (!payment.providerPaymentIds.includes(entity.id)) payment.providerPaymentIds.push(entity.id);
    } else if (eventType === "payment.failed") {
      let transaction = payment.transactions.find(
        (item) => item.kind === "collection" && item.providerOrderId === entity.order_id,
      );
      if (!transaction) {
        throw notFound("Payment order reservation for this provider event was not found.");
      }
      if (transaction.state !== "succeeded") {
        transaction.state = "failed";
        transaction.failureCode = "PROVIDER_PAYMENT_FAILED";
        transaction.providerPaymentId = entity.id || null;
      }
      if (!transaction.providerEventIds.includes(eventId)) transaction.providerEventIds.push(eventId);
    } else {
      const transaction = payment.transactions.find(
        (item) => item.kind === "refund" &&
          item.providerRefundId === entity.id,
      );
      if (!transaction) throw notFound("Refund attempt for this provider event was not found.");
      transaction.providerRefundId = entity.id;
      if (!transaction.providerEventIds.includes(eventId)) transaction.providerEventIds.push(eventId);
      transaction.occurredAt = eventTime;
      if (eventType === "refund.processed") {
        transaction.state = "succeeded";
        transaction.failureCode = null;
      } else if (transaction.state !== "succeeded") {
        transaction.state = "failed";
        transaction.failureCode = "PROVIDER_REFUND_FAILED";
      }
    }

    updatePaymentTotals(payment);
    await payment.save({ session });
    await writeAudit({
      session,
      actorType: "provider",
      action: `payment.${eventType.replace(".", "_")}`,
      entityType: "Payment",
      entityId: payment._id,
      requestId,
      changes: [],
      metadata: { eventId, eventType },
    });
    if (capturedNow) {
      const member = await Member.findById(payment.memberId).session(session);
      await enqueueWhatsAppNotification({
        memberId: member._id,
        eventType: "payment_receipt",
        idempotencyKey: `whatsapp:payment:${payment._id}:receipt:${entity.id}`,
        parameters: [member.fullName, formatPaise(entity.amount), "online"],
        relatedPaymentId: payment._id,
        session,
      });
    }
    return { received: true };
  });
}
