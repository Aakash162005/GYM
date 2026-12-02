import * as catalogService from "../services/catalogService.js";

export async function listAdminPlans(req, res) {
  res.json(await catalogService.listAdminPlans(req.validated.query));
}

export async function createPlan(req, res) {
  const data = await catalogService.createPlan(req.validated.body, req.auth.accountId, req.requestId);
  res.status(201).json({ data });
}

export async function updatePlan(req, res) {
  const data = await catalogService.updatePlan(
    req.validated.params.planId,
    req.validated.body,
    req.auth.accountId,
    req.requestId,
  );
  res.json({ data });
}

export async function archivePlan(req, res) {
  const data = await catalogService.archivePlan(
    req.validated.params.planId,
    req.auth.accountId,
    req.requestId,
  );
  res.json({ data });
}
