const mongoose = require("mongoose");

const promoRedemptionSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    email: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    archived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

promoRedemptionSchema.index(
  { code: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $gt: "" } } }
);
promoRedemptionSchema.index(
  { code: 1, phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $gt: "" } } }
);
promoRedemptionSchema.index(
  { code: 1, user: 1 },
  { unique: true, partialFilterExpression: { user: { $type: "objectId" } } }
);
promoRedemptionSchema.index(
  { order: 1 },
  { unique: true, partialFilterExpression: { order: { $type: "objectId" } } }
);

module.exports =
  mongoose.models.PromoRedemption ||
  mongoose.model("PromoRedemption", promoRedemptionSchema);
