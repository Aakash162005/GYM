import * as memberService from "../services/memberService.js";

export async function myProfile(req, res) {
  res.json({ data: await memberService.getMyProfile(req.auth.memberId) });
}

export async function updateMyProfile(req, res) {
  res.json({
    data: await memberService.updateMyProfile(req.auth.memberId, req.validated.body, req.requestId),
  });
}

export async function whatsappConsent(req, res) {
  res.json({
    data: await memberService.setWhatsappConsent(
      req.auth.memberId,
      req.auth.accountId,
      req.validated.body,
      req.requestId,
    ),
  });
}

export async function listMembers(req, res) {
  res.json(await memberService.listMembers(req.validated.query));
}

export async function memberDetail(req, res) {
  res.json({ data: await memberService.getMemberDetail(req.validated.params.memberId) });
}

export async function updateMember(req, res) {
  res.json({
    data: await memberService.updateMember(
      req.validated.params.memberId,
      req.validated.body,
      req.auth.accountId,
      req.auth.role,
      req.requestId,
    ),
  });
}
