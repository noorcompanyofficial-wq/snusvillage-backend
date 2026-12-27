const mongoose = require("mongoose");

const checkoutReminderOptOutSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    orderId: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.CheckoutReminderOptOut ||
  mongoose.model("CheckoutReminderOptOut", checkoutReminderOptOutSchema);
