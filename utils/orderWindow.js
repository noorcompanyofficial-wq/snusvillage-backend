// Admin fresh start. Records before this instant stay in the database
// but are left out of admin lists, counts, revenue and charts.
// Orders, contact messages, wholesale applications and carts all use it.
// London is UTC+0 on 7 Dec 2026, so midnight London is 2026-12-07T00:00:00Z.
// Records at or after the cutoff still show. Set ORDERS_FRESH_START
// to move the line.

const DEFAULT_FRESH_START = "2026-12-07T00:00:00Z";

function ordersFreshStart() {
  const raw = String(process.env.ORDERS_FRESH_START || DEFAULT_FRESH_START).trim();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return new Date(DEFAULT_FRESH_START);
  return parsed;
}

function orderIsArchived(order) {
  if (!order || !order.createdAt) return false;
  return new Date(order.createdAt).getTime() < ordersFreshStart().getTime();
}

// Copy a Mongo filter and restrict it to the live window, or to the
// archive when archived is true. An existing createdAt bound is kept
// and combined, so "today" still means today inside the live window.
function withOrderWindow(filter = {}, archived = false) {
  const cutoff = ordersFreshStart();
  const windowMatch = archived
    ? { createdAt: { $lt: cutoff } }
    : { createdAt: { $gte: cutoff } };
  const next = { ...filter };
  if (!next.createdAt) {
    next.createdAt = windowMatch.createdAt;
    return next;
  }
  next.$and = [...(next.$and || []), { createdAt: next.createdAt }, windowMatch];
  delete next.createdAt;
  return next;
}

module.exports = {
  ordersFreshStart,
  orderIsArchived,
  withOrderWindow,
};
