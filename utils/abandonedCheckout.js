const crypto = require("crypto");
const mongoose = require("mongoose");
const Order = require("../models/order");
const StoreSettings = require("../models/StoreSettings");
const CheckoutReminderOptOut = require("../models/CheckoutReminderOptOut");
const { sendAbandonedCheckoutEmail } = require("./orderEmails");

const REMINDER_DELAY_MS = 60 * 60 * 1000;
const REMINDER_MAX_AGE_MS = 48 * 60 * 60 * 1000;
const REMINDER_EMAIL_WINDOW_MS = 24 * 60 * 60 * 1000;
const SURROUNDING_PERIOD_MS = 24 * 60 * 60 * 1000;
const REMINDER_INTERVAL_MS = 5 * 60 * 1000;
const MAX_SEND_ATTEMPTS = 3;

function reminderSecret() {
  return process.env.SESSION_SECRET || process.env.JWT_SECRET || "dev_fallback_secret_change_later";
}

function hmacToken(value) {
  return crypto.createHmac("sha256", reminderSecret()).update(String(value)).digest("hex");
}

function reminderToken(orderId, email) {
  return hmacToken(`${String(orderId)}:${String(email || "").trim().toLowerCase()}`);
}

function restoreToken(orderId, email) {
  return hmacToken(`restore:${String(orderId)}:${String(email || "").trim().toLowerCase()}`);
}

function tokensMatch(expected, supplied) {
  const a = Buffer.from(String(expected || ""), "utf8");
  const b = Buffer.from(String(supplied || ""), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function publicBaseUrl() {
  return String(process.env.APP_URL || process.env.BASE_URL || "https://www.snusvillage.com").replace(/\/$/, "");
}

function normaliseEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function optOutUrl(order) {
  const email = normaliseEmail(order.customer?.email);
  const token = reminderToken(order._id, email);
  return `${publicBaseUrl()}/checkout/reminder-opt-out?order=${encodeURIComponent(order._id)}&token=${token}`;
}

function restoreCartUrl(order) {
  const email = normaliseEmail(order.customer?.email);
  const token = restoreToken(order._id, email);
  return `${publicBaseUrl()}/checkout/restore-cart?order=${encodeURIComponent(order._id)}&token=${token}`;
}

async function loadReminderSettings() {
  if (mongoose.connection.readyState !== 1) {
    return { enabled: false, enabledAt: null };
  }
  const settings = await StoreSettings.findOne({ key: "store" }).lean();
  return {
    enabled: Boolean(settings?.abandonedCheckoutReminderEnabled),
    enabledAt: settings?.abandonedCheckoutReminderEnabledAt || null,
  };
}

async function markOrders(ids, fields) {
  if (!ids.length) return;
  await Order.updateMany({ _id: { $in: ids } }, { $set: fields });
}

async function hasPaidNearby(order) {
  const email = normaliseEmail(order.customer?.email);
  const sessionId = String(order.sessionId || "").trim();
  const since = new Date(new Date(order.createdAt).getTime() - SURROUNDING_PERIOD_MS);
  const clauses = [];
  if (email) {
    clauses.push({ "customer.email": { $regex: `^${escapeRegex(email)}$`, $options: "i" } });
  }
  if (sessionId) clauses.push({ sessionId });
  if (!clauses.length) return false;

  const paid = await Order.findOne({
    paymentStatus: "paid",
    createdAt: { $gte: since },
    $or: clauses,
  })
    .select("_id")
    .lean();
  return Boolean(paid);
}

async function emailRemindedRecently(email) {
  const since = new Date(Date.now() - REMINDER_EMAIL_WINDOW_MS);
  const recent = await Order.findOne({
    "customer.email": { $regex: `^${escapeRegex(email)}$`, $options: "i" },
    "emailNotifications.abandonedReminderSent": true,
    "emailNotifications.abandonedReminderSentAt": { $gte: since },
  })
    .select("_id")
    .lean();
  return Boolean(recent);
}

async function sendDueReminders() {
  const { enabled, enabledAt } = await loadReminderSettings();
  if (!enabled || !enabledAt) return { sent: 0, skipped: 0 };

  const now = Date.now();
  const newestAllowed = new Date(now - REMINDER_DELAY_MS);
  const oldestAllowed = new Date(now - REMINDER_MAX_AGE_MS);
  const enabledSince = new Date(enabledAt);
  const windowStart = enabledSince > oldestAllowed ? enabledSince : oldestAllowed;

  const candidates = await Order.find({
    paymentStatus: { $in: ["pending", "failed"] },
    orderStatus: { $ne: "cancelled" },
    "customer.email": { $exists: true, $nin: ["", null] },
    createdAt: { $gte: windowStart, $lte: newestAllowed },
    "emailNotifications.abandonedReminderSent": { $ne: true },
    "emailNotifications.abandonedReminderOptOut": { $ne: true },
    "emailNotifications.abandonedReminderSkipped": { $ne: true },
    $or: [
      { "emailNotifications.abandonedReminderAttempts": { $exists: false } },
      { "emailNotifications.abandonedReminderAttempts": { $lt: MAX_SEND_ATTEMPTS } },
    ],
  })
    .sort({ createdAt: -1 })
    .limit(80);

  const latestByEmail = new Map();
  for (const order of candidates) {
    const email = normaliseEmail(order.customer?.email);
    if (!email || latestByEmail.has(email)) continue;
    latestByEmail.set(email, order);
  }

  let sent = 0;
  let skipped = 0;

  for (const [email, order] of latestByEmail.entries()) {
    const olderIds = candidates
      .filter((item) => normaliseEmail(item.customer?.email) === email && String(item._id) !== String(order._id))
      .map((item) => item._id);
    if (olderIds.length) {
      await markOrders(olderIds, { "emailNotifications.abandonedReminderSkipped": true });
    }

    const optedOut = await CheckoutReminderOptOut.findOne({ email }).lean();
    if (optedOut) {
      await Order.updateOne(
        { _id: order._id },
        { $set: { "emailNotifications.abandonedReminderOptOut": true } }
      );
      skipped += 1;
      continue;
    }

    if (await hasPaidNearby(order) || (await emailRemindedRecently(email))) {
      await Order.updateOne(
        { _id: order._id },
        { $set: { "emailNotifications.abandonedReminderSkipped": true } }
      );
      skipped += 1;
      continue;
    }

    const claimed = await Order.findOneAndUpdate(
      {
        _id: order._id,
        paymentStatus: { $in: ["pending", "failed"] },
        "emailNotifications.abandonedReminderSent": { $ne: true },
        "emailNotifications.abandonedReminderOptOut": { $ne: true },
        "emailNotifications.abandonedReminderSkipped": { $ne: true },
      },
      {
        $inc: { "emailNotifications.abandonedReminderAttempts": 1 },
      },
      { returnDocument: "after" }
    );

    if (!claimed) {
      skipped += 1;
      continue;
    }

    if (claimed.paymentStatus === "paid" || (await hasPaidNearby(claimed))) {
      await Order.updateOne(
        { _id: claimed._id },
        { $set: { "emailNotifications.abandonedReminderSkipped": true } }
      );
      skipped += 1;
      continue;
    }

    try {
      const result = await sendAbandonedCheckoutEmail(claimed, optOutUrl(claimed), restoreCartUrl(claimed));
      if (!result?.ok) {
        const attempts = Number(claimed.emailNotifications?.abandonedReminderAttempts || 1);
        await Order.updateOne(
          { _id: claimed._id, paymentStatus: { $ne: "paid" } },
          {
            $set: {
              "emailNotifications.lastAbandonedReminderError": result?.message || "Reminder email failed",
              "emailNotifications.abandonedReminderSkipped": attempts >= MAX_SEND_ATTEMPTS,
            },
          }
        );
        skipped += 1;
        continue;
      }

      await Order.updateOne(
        { _id: claimed._id },
        {
          $set: {
            "emailNotifications.abandonedReminderSent": true,
            "emailNotifications.abandonedReminderSentAt": new Date(),
            "emailNotifications.lastAbandonedReminderError": "",
          },
        }
      );
      sent += 1;
    } catch (err) {
      const attempts = Number(claimed.emailNotifications?.abandonedReminderAttempts || 1);
      await Order.updateOne(
        { _id: claimed._id },
        {
          $set: {
            "emailNotifications.lastAbandonedReminderError": err.message,
            "emailNotifications.abandonedReminderSkipped": attempts >= MAX_SEND_ATTEMPTS,
          },
        }
      );
      skipped += 1;
    }
  }

  return { sent, skipped };
}

function startAbandonedCheckoutWorker() {
  const run = () => {
    sendDueReminders()
      .then((result) => {
        if (result.sent) {
          console.log(`Abandoned checkout reminders sent: ${result.sent}`);
        }
      })
      .catch((err) => {
        console.log("Abandoned checkout reminder worker failed:", err.message);
      });
  };

  setTimeout(run, 20 * 1000);
  setInterval(run, REMINDER_INTERVAL_MS);
}

module.exports = {
  REMINDER_DELAY_MS,
  reminderToken,
  restoreToken,
  tokensMatch,
  optOutUrl,
  restoreCartUrl,
  sendDueReminders,
  startAbandonedCheckoutWorker,
};
