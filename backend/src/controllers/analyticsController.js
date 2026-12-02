import * as analyticsService from "../services/analyticsService.js";

export async function dashboard(req, res) {
  res.json({ data: await analyticsService.dashboardSummary(req.validated.query) });
}

export async function membershipReport(req, res) {
  res.json({ data: await analyticsService.membershipReport(req.validated.query) });
}

export async function paymentReport(req, res) {
  res.json({ data: await analyticsService.paymentReport(req.validated.query) });
}
