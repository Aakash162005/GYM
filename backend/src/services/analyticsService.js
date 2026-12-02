import { env } from "../config/env.js";
import { Membership } from "../models/Membership.js";
import { Payment } from "../models/Payment.js";
import { Registration } from "../models/Registration.js";
import { dateRange, gymToday, membershipStatus, paymentStatus } from "../utils/date.js";
import { AppError } from "../utils/errors.js";

const registrationStates = ["pending", "approved", "rejected"];
const membershipStates = ["upcoming", "active", "expired", "cancelled"];
const paymentStates = ["pending", "partial", "paid", "overdue", "refunded"];

function counts(states) {
  return Object.fromEntries(states.map((state) => [state, 0]));
}

function createdRange(from, to) {
  return {
    $gte: new Date(`${from}T00:00:00.000Z`),
    $lte: new Date(`${to}T23:59:59.999Z`),
  };
}

export async function dashboardSummary(query) {
  const period = dateRange(query.from, query.to, env.GYM_TIMEZONE);
  const dateFilter = { createdAt: createdRange(period.from, period.to) };
  const [registrations, memberships, payments] = await Promise.all([
    Registration.find(dateFilter).select("status").lean(),
    Membership.find({}).select("status startsOn endsOn").lean(),
    Payment.find(dateFilter).lean(),
  ]);
  const registrationCounts = counts(registrationStates);
  for (const registration of registrations) registrationCounts[registration.status] += 1;
  const membershipCounts = counts(membershipStates);
  const today = gymToday(env.GYM_TIMEZONE);
  for (const membership of memberships) membershipCounts[membershipStatus(membership, today)] += 1;
  const paymentCounts = counts(paymentStates);
  let collectedPaise = 0;
  for (const payment of payments) {
    const state = paymentStatus(payment, today);
    paymentCounts[state.status] += 1;
    collectedPaise += payment.transactions
      .filter((item) => item.kind === "collection" && item.state === "succeeded" && item.occurredAt >= new Date(`${period.from}T00:00:00.000Z`) && item.occurredAt <= new Date(`${period.to}T23:59:59.999Z`))
      .reduce((sum, item) => sum + item.amountPaise, 0);
  }
  return {
    period,
    registrations: registrationCounts,
    memberships: membershipCounts,
    payments: { ...paymentCounts, collectedPaise },
  };
}

export async function membershipReport(query) {
  const period = dateRange(query.from, query.to, env.GYM_TIMEZONE);
  const filter = {};
  if (query.planId) filter.planId = query.planId;
  filter.startsOn = { $lte: period.to };
  filter.endsOn = { $gte: period.from };
  const memberships = await Membership.find(filter).lean();
  const countsByStatus = counts(membershipStates);
  const countsByPlan = new Map();
  for (const membership of memberships) {
    const status = membershipStatus(membership, period.to);
    countsByStatus[status] += 1;
    const name = membership.planSnapshot.planName;
    countsByPlan.set(name, (countsByPlan.get(name) || 0) + 1);
  }
  return {
    ...period,
    countsByStatus,
    byPlan: [...countsByPlan].map(([planName, count]) => ({ planName, count })),
  };
}

export async function paymentReport(query) {
  const period = dateRange(query.from, query.to, env.GYM_TIMEZONE);
  const filter = { createdAt: createdRange(period.from, period.to) };
  if (query.channel) filter.channel = query.channel;
  const payments = await Payment.find(filter).lean();
  const countsByStatus = counts(paymentStates);
  let collectedPaise = 0;
  let refundedPaise = 0;
  const start = new Date(`${period.from}T00:00:00.000Z`);
  const end = new Date(`${period.to}T23:59:59.999Z`);
  const today = gymToday(env.GYM_TIMEZONE);
  for (const payment of payments) {
    const computed = paymentStatus(payment, today);
    if (query.status && query.status !== computed.status) continue;
    countsByStatus[computed.status] += 1;
    for (const transaction of payment.transactions) {
      if (transaction.state !== "succeeded" || transaction.occurredAt < start || transaction.occurredAt > end) continue;
      if (transaction.kind === "collection") collectedPaise += transaction.amountPaise;
      if (transaction.kind === "refund") refundedPaise += transaction.amountPaise;
    }
  }
  return { ...period, countsByStatus, collectedPaise, refundedPaise };
}

export function validateDashboardRange(query) {
  const range = dateRange(query.from, query.to, env.GYM_TIMEZONE);
  if (query.from && !query.to) throw new AppError(400, "INVALID_QUERY", "Provide both from and to dates.");
  return range;
}
