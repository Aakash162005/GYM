import * as membershipService from "../services/membershipService.js";

export async function listMine(req, res) {
  res.json(await membershipService.listMemberMemberships(req.auth.memberId, req.validated.query));
}

export async function listAdmin(req, res) {
  res.json(await membershipService.listAdminMemberships(req.validated.query));
}

export async function cancel(req, res) {
  const data = await membershipService.cancelMembership(
    req.validated.params.membershipId,
    req.validated.body.reason,
    req.auth.accountId,
    req.requestId,
  );
  res.json({ data });
}
