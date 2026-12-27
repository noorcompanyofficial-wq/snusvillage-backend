const mongoose = require("mongoose");
const FunnelEvent = require("../models/FunnelEvent");

function visitorFrom(req) {
  return {
    visitorId: req?.cookies?.sv_visitor_id || "",
    sessionId: req?.sessionID || "",
    user: req?.session?.user?._id || null,
  };
}

async function recordFunnelEvent(type, details = {}, req = null) {
  if (mongoose.connection.readyState !== 1) return;
  const visitor = visitorFrom(req);
  try {
    await FunnelEvent.create({
      type,
      visitorId: details.visitorId || visitor.visitorId,
      sessionId: details.sessionId || visitor.sessionId,
      user: details.user || visitor.user,
      productId: details.productId ? String(details.productId) : "",
      orderId: details.orderId ? String(details.orderId) : "",
      path: details.path || req?.path || "",
    });
  } catch (err) {
    console.log("Funnel event save failed:", err.message);
  }
}

module.exports = { recordFunnelEvent };
