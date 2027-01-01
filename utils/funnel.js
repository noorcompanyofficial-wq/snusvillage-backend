const mongoose = require("mongoose");
const FunnelEvent = require("../models/FunnelEvent");

const botPattern = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|monitor/i;

function visitorFrom(req) {
  return {
    visitorId: req?.cookies?.sv_visitor_id || "",
    sessionId: req?.sessionID || "",
    user: req?.session?.user?._id || null,
  };
}

function isBot(req) {
  return botPattern.test(req?.get?.("user-agent") || "");
}

async function recordFunnelEvent(type, details = {}, req = null) {
  try {
    if (mongoose.connection.readyState !== 1) return;
    if (isBot(req)) return;

    const visitor = visitorFrom(req);
    const sessionId = details.sessionId || visitor.sessionId;
    const path = details.path || req?.path || "";
    const productId = details.productId ? String(details.productId) : "";
    const postcodeArea = details.postcodeArea
      ? String(details.postcodeArea).trim().toUpperCase()
      : "";

    if ((type === "product_view" || type === "checkout_started") && sessionId) {
      const existing = await FunnelEvent.findOne({
        type,
        sessionId,
        ...(type === "product_view" ? { path } : {}),
      })
        .select("_id")
        .lean();
      if (existing) return;
    }

    if (type === "delivery_outside_area") {
      if (!postcodeArea) return;
      if (sessionId) {
        const existing = await FunnelEvent.findOne({ type, sessionId, postcodeArea })
          .select("_id")
          .lean();
        if (existing) return;
      }
    }

    await FunnelEvent.create({
      type,
      visitorId: details.visitorId || visitor.visitorId,
      sessionId,
      user: details.user || visitor.user,
      productId,
      orderId: details.orderId ? String(details.orderId) : "",
      path,
      postcodeArea,
    });
  } catch (err) {
    console.log("Funnel event save failed:", err.message);
  }
}

module.exports = { recordFunnelEvent, isBot };
