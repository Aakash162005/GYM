import * as paymentService from "../services/paymentService.js";

export async function createOrder(req, res) {
  const data = await paymentService.createOrder(
    req.validated.body.registrationId,
    req.auth.memberId,
    req.idempotencyKey,
  );
  res.status(201).json({ data });
}

export async function recordOffline(req, res) {
  const result = await paymentService.recordOfflineCollection(
    req.validated.params.paymentId,
    req.validated.body,
    req.auth,
    req.idempotencyKey,
    req.requestId,
  );
  const { payment, transaction } = result;
  res.status(result.replayed ? 200 : 201).json({
    data: {
      paymentId: payment.id,
      status: payment.status,
      amountDuePaise: payment.amountDuePaise,
      amountCollectedPaise: payment.amountCollectedPaise,
      amountRefundedPaise: payment.amountRefundedPaise,
      transaction,
    },
  });
}

export async function listAdmin(req, res) {
  res.json(await paymentService.listAdminPayments(req.validated.query));
}

export async function listMine(req, res) {
  res.json(await paymentService.listMemberPayments(req.auth.memberId, req.validated.query));
}

export async function refund(req, res) {
  const data = await paymentService.initiateRefund(
    req.validated.params.paymentId,
    req.validated.body,
    req.auth,
    req.idempotencyKey,
    req.requestId,
  );
  res.status(202).json({ data });
}

export async function razorpayWebhook(req, res) {
  const result = await paymentService.processRazorpayWebhook(
    req.body,
    req.get("X-Razorpay-Signature"),
    req.get("X-Razorpay-Event-Id"),
    req.requestId,
  );
  res.status(200).json(result);
}
