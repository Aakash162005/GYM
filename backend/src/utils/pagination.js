import { AppError } from "./errors.js";

export function getPagination(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    throw new AppError(400, "INVALID_QUERY", `page must be positive and limit must be between 1 and ${maxLimit}.`);
  }
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function paginationResult(page, limit, totalItems) {
  return {
    page,
    limit,
    totalItems,
    totalPages: totalItems === 0 ? 0 : Math.ceil(totalItems / limit),
  };
}

export function parseSort(value, allowedFields, defaultValue) {
  if (!value) return defaultValue;
  const [field, direction = "asc"] = value.split(":");
  if (!allowedFields.includes(field) || !["asc", "desc"].includes(direction)) {
    throw new AppError(400, "INVALID_QUERY", "Sort field or direction is not allowed.");
  }
  return { [field]: direction === "asc" ? 1 : -1 };
}

export function parseStatusFilter(value, allowed) {
  if (!value) return undefined;
  const values = value.split(",").map((item) => item.trim()).filter(Boolean);
  if (!values.length || values.some((item) => !allowed.includes(item))) {
    throw new AppError(400, "INVALID_QUERY", "Status filter contains an unsupported value.");
  }
  return values.length === 1 ? values[0] : { $in: values };
}
