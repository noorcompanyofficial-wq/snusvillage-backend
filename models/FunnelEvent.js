const mongoose = require("mongoose");

const funnelEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ["product_view", "add_to_cart", "checkout_started", "paid", "delivery_outside_area"],
      index: true,
    },
    visitorId: { type: String, default: "", index: true },
    sessionId: { type: String, default: "" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    productId: { type: String, default: "" },
    orderId: { type: String, default: "" },
    path: { type: String, default: "" },
    postcodeArea: { type: String, default: "" },
  },
  { timestamps: true }
);

funnelEventSchema.index({ type: 1, createdAt: -1 });
funnelEventSchema.index({ createdAt: -1 });

module.exports = mongoose.models.FunnelEvent || mongoose.model("FunnelEvent", funnelEventSchema);
