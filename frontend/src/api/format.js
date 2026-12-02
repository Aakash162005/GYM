export function formatMoney(paise, currency = "INR") {
  if (!Number.isSafeInteger(paise)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function formatBusinessDate(value) {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value));
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
    new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
}

export function todayLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function unwrapList(result) {
  return Array.isArray(result?.data) ? result.data : [];
}

export function paginationOf(result) {
  return result?.pagination || { page: 1, limit: 20, totalItems: 0, totalPages: 0 };
}

export function statusLabel(status = "") {
  return status.replaceAll("_", " ");
}
