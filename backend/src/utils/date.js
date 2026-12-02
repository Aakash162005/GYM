import { AppError } from "./errors.js";

export function isDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function gymToday(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addCalendarDays(dateOnly, days) {
  if (!isDateOnly(dateOnly) || !Number.isSafeInteger(days)) {
    throw new AppError(422, "VALIDATION_ERROR", "A valid business date and whole-day offset are required.");
  }
  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function membershipStatus(membership, today) {
  if (membership.status === "cancelled") return "cancelled";
  if (today < membership.startsOn) return "upcoming";
  if (today <= membership.endsOn) return "active";
  return "expired";
}

export function paymentStatus(payment, today) {
  const collected = payment.transactions
    .filter((item) => item.kind === "collection" && item.state === "succeeded")
    .reduce((total, item) => total + item.amountPaise, 0);
  const refunded = payment.transactions
    .filter((item) => item.kind === "refund" && item.state === "succeeded")
    .reduce((total, item) => total + item.amountPaise, 0);
  const netPaid = Math.max(0, collected - refunded);
  if (refunded > 0 && netPaid === 0) return { status: "refunded", collected, refunded, netPaid };
  if (netPaid >= payment.amountDuePaise) return { status: "paid", collected, refunded, netPaid };
  if (netPaid > 0) return { status: "partial", collected, refunded, netPaid };
  if (payment.dueOn && today > payment.dueOn) {
    return { status: "overdue", collected, refunded, netPaid };
  }
  return { status: "pending", collected, refunded, netPaid };
}

export function dateRange(from, to, timeZone, now = new Date()) {
  const end = to || gymToday(timeZone, now);
  const start = from || `${end.slice(0, 7)}-01`;
  if (!isDateOnly(start) || !isDateOnly(end) || start > end) {
    throw new AppError(400, "INVALID_QUERY", "Provide a valid ordered date range.");
  }
  const startDate = new Date(`${start}T00:00:00Z`);
  const endDate = new Date(`${end}T00:00:00Z`);
  if ((endDate - startDate) / 86400000 > 365) {
    throw new AppError(400, "INVALID_QUERY", "Date range cannot exceed 366 days.");
  }
  return { from: start, to: end };
}
