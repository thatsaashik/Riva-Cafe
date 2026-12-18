import mongoose from "mongoose";

export function escapeRegex(str = "") {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(id) {
  return Boolean(id) && mongoose.isValidObjectId(id);
}

export function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(String(value).trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function parsePagination(query = {}, defaultLimit = 12, maxLimit = 100) {
  const hasPagination =
    query.page !== undefined || query.limit !== undefined || query.paginated === "1";
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10);
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : defaultLimit)
  );
  const skip = (page - 1) * limit;
  return { hasPagination, page, limit, skip };
}

export function parseDateRange(from, to) {
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  let start = null;
  let end = null;

  if (from) {
    if (!dateRe.test(String(from))) {
      return { error: "Invalid 'from' date format (expected YYYY-MM-DD)" };
    }
    start = new Date(`${from}T00:00:00`);
    if (Number.isNaN(start.getTime())) {
      return { error: "Invalid 'from' date" };
    }
  }

  if (to) {
    if (!dateRe.test(String(to))) {
      return { error: "Invalid 'to' date format (expected YYYY-MM-DD)" };
    }
    end = new Date(`${to}T23:59:59.999`);
    if (Number.isNaN(end.getTime())) {
      return { error: "Invalid 'to' date" };
    }
  }

  if (start && end && start > end) {
    return { error: "'From' date cannot be after 'To' date" };
  }

  return { start, end };
}

export function paginatedResponse(items, total, page, limit) {
  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
