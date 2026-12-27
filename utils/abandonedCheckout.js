const crypto = require("crypto");
const mongoose = require("mongoose");
const Order = require("../models/order");
const StoreSettings = require("../models/StoreSettings");
const CheckoutReminderOptOut = require("../models/CheckoutReminderOptOut");
const { sendAbandonedCheckoutEmail } = require("./orderEmails");

const REMINDER_DELAY_MS = 60 * 60 * 1000;
const REMINDER_INTERVAL_MS = 5 * 60 * 1000;

function reminderSecret() {
  return process.env.SESSION_SECRET || process.env.JWT_SECRET || "dev_fallback_secret_change_later";
}

function reminderToken(orderId, email) {
  return crypto
    .createHmac("sha256", reminderSecret())
    .update(`${String(orderId)}:${String(email || "").trim().toLowerCase()}`)
    .digest("hex");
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

function optOutUrl(order) {
  const email = String(order.customer?.email || "").trim().toLowerCase();
  const token = reminderToken(order._id, email);
  return `${publicBaseUrl()}/checkout/reminder-opt-out?order=${encodeURIComponent(order._id)}&token=${token}`;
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

async function sendDueReminders() {
  const { enabled, enabledAt } = await loadReminderSettings();
  if (!enabled || !enabledAt) return { sent: 0, skipped: 0 };

  const cutoff = new Date(Date.now() - REMINDER_DELAY_MS);
  const enabledSince = new Date(enabledAt);

  const candidates = await Order.find({
    paymentStatus: { $in: ["pending", "failed"] },
    orderStatus: { $ne: "cancelled" },
    "customer.email": { $exists: true, $nin: ["", null] },
    createdAt: { $gte: enabledSince, $lte: cutoff },
    "emailNotifications.abandonedReminderSent": { $ne: true },
    "emailNotifications.abandonedReminderOptOut": { $ne: true },
  })
    .sort({ createdAt: 1 })
    .limit(40);

  let sent = 0;
  let skipped = 0;

  for (const order of candidates) {
    const email = String(order.customer?.email || "").trim().toLowerCase();
    if (!email) {
      skipped += 1;
      continue;
    }

    const optedOut = await CheckoutReminderOptOut.findOne({ email }).lean();
    if (optedOut) {
      order.emailNotifications = {
        ...(order.emailNotifications || {}),
        abandonedReminderOptOut: true,
      };
      await order.save();
      skipped += 1;
      continue;
    }

    const claimed = await Order.findOneAndUpdate(
      {
        _id: order._id,
        paymentStatus: { $in: ["pending", "failed"] },
        "emailNotifications.abandonedReminderSent": { $ne: true },
        "emailNotifications.abandonedReminderOptOut": { $ne: true },
      },
      {
        $set: {
          "emailNotifications.abandonedReminderSent": true,
          "emailNotifications.abandonedReminderSentAt": new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!claimed) {
      skipped += 1;
      continue;
    }

    if (claimed.paymentStatus === "paid") {
      skipped += 1;
      continue;
    }

    try {
      const result = await sendAbandonedCheckoutEmail(claimed, optOutUrl(claimed));
      if (!result?.ok) {
        await Order.updateOne(
          { _id: claimed._id, paymentStatus: { $ne: "paid" } },
          {
            $set: {
              "emailNotifications.abandonedReminderSent": false,
              "emailNotifications.abandonedReminderSentAt": null,
              "emailNotifications.lastAbandonedReminderError": result?.message || "Reminder email failed",
            },
          }
        );
        skipped += 1;
        continue;
      }
      sent += 1;
    } catch (err) {
      await Order.updateOne(
        { _id: claimed._id },
        {
          $set: {
            "emailNotifications.abandonedReminderSent": false,
            "emailNotifications.abandonedReminderSentAt": null,
            "emailNotifications.lastAbandonedReminderError": err.message,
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
  tokensMatch,
  optOutUrl,
  sendDueReminders,
  startAbandonedCheckoutWorker,
};
