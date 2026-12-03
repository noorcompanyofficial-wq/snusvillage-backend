const mongoose = require("mongoose");

// One row per loyalty points movement, so a customer's balance can always
// be explained: earn (paid order), redeem (spent at checkout), restore
// (points given back when an order fails / is cancelled / refunded).
const loyaltyTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    type: {
      type: String,
      enum: ["earn", "redeem", "restore"],
      required: true,
    },
    // Signed: earn/restore are positive, redeem is negative.
    points: {
      type: Number,
      required: true,
    },
    balanceAfter: {
      type: Number,
      default: null,
    },
    note: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.LoyaltyTransaction ||
  mongoose.model("LoyaltyTransaction", loyaltyTransactionSchema);
