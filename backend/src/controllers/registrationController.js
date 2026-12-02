import * as registrationService from "../services/registrationService.js";

export async function create(req, res) {
  const result = await registrationService.createRegistration(
    req.validated.body,
    req.auth.memberId,
    req.auth.accountId,
    req.idempotencyKey,
    req.requestId,
  );
  res.status(result.replayed ? 200 : 201).json({
    data: { registration: result.registration, payment: result.payment },
  });
}

export async function get(req, res) {
  const data = await registrationService.getRegistration(req.validated.params.registrationId, req.auth);
  res.json({ data });
}

export async function listAdmin(req, res) {
  res.json(await registrationService.listRegistrations(req.validated.query));
}

export async function approve(req, res) {
  const data = await registrationService.approveRegistration(
    req.validated.params.registrationId,
    req.validated.body.note,
    req.auth.accountId,
    req.auth.role,
    req.requestId,
  );
  res.json({ data });
}

export async function reject(req, res) {
  const data = await registrationService.rejectRegistration(
    req.validated.params.registrationId,
    req.validated.body.reason,
    req.auth.accountId,
    req.auth.role,
    req.requestId,
  );
  res.json({ data });
}
