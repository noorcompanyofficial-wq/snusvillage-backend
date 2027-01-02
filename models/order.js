const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
  },
  name: String,
  brand: String,
  image: String,
  quantity: {
    type: Number,
    default: 1,
  },
  price: {
    type: Number,
    required: true,
  },
});

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    sessionId: {
      type: String,
      default: "",
    },

    customer: {
      email: String,
      firstName: String,
      lastName: String,
      phone: String,
    },

    delivery: {
      country: String,
      address: String,
      city: String,
      postcode: String,
      building: { type: String, default: "" },
      road: { type: String, default: "" },
      block: { type: String, default: "" },
      area: { type: String, default: "" },
    },

    billing: {
      country: { type: String, default: "" },
      address: { type: String, default: "" },
      city: { type: String, default: "" },
      postcode: { type: String, default: "" },
    },

    fulfilment: {
      method: {
        type: String,
        enum: ["delivery", "click_collect"],
        default: "delivery",
      },
      deliveryService: {
        type: String,
        enum: ["standard", "next_day", "collection", "hand_delivery", "postal", "bahrain"],
        default: "standard",
      },
      deliveryServiceLabel: {
        type: String,
        default: "Standard Delivery",
      },
      deliveryCutoff: {
        type: String,
        default: "",
      },
      collectionBranch: {
        type: String,
        default: "",
      },
      collectionAddress: {
        type: String,
        default: "",
      },
      collectionDate: {
        type: String,
        default: "",
      },
    },

    items: [orderItemSchema],

    subtotal: {
      type: Number,
      required: true,
    },

    shipping: {
      type: Number,
      default: 0,
    },

    discount: {
      code: {
        type: String,
        default: "",
      },
      type: {
        type: String,
        default: "",
      },
      value: {
        type: Number,
        default: 0,
      },
      amount: {
        type: Number,
        default: 0,
      },
    },

    // Loyalty points on this order (see utils/loyalty.js)
    loyalty: {
      pointsRedeemed: { type: Number, default: 0 },
      pointsDiscount: { type: Number, default: 0 },
      pointsEarned: { type: Number, default: 0 },
      pointsAwarded: { type: Boolean, default: false },
      pointsReturned: { type: Boolean, default: false },
    },

    total: {
      type: Number,
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    orderStatus: {
      type: String,
      enum: ["new", "processing", "packed", "shipped", "completed", "cancelled"],
      default: "new",
    },

    sumup: {
      expressAttemptId: {
        type: String,
        default: "",
      },
      clearCartOnPayment: {
        type: Boolean,
        default: true,
      },
      checkoutId: {
        type: String,
        default: "",
      },
      checkoutReference: {
        type: String,
        default: "",
      },
      checkoutUrl: {
        type: String,
        default: "",
      },
      status: {
        type: String,
        default: "",
      },
      paidAt: {
        type: Date,
        default: null,
      },
      error: {
        type: String,
        default: "",
      },
      fulfilmentFinalised: {
        type: Boolean,
        default: false,
      },
      refunded: {
        type: Boolean,
        default: false,
      },
      refundedAt: {
        type: Date,
        default: null,
      },
      refundAmount: {
        type: Number,
        default: 0,
      },
      refundTransactionId: {
        type: String,
        default: "",
      },
      refundError: {
        type: String,
        default: "",
      },
      refundedBy: {
        type: String,
        default: "",
      },
    },

    adminNotes: {
      type: String,
      default: "",
    },

    ageCheck: {
      status: { type: String, default: "" },
      method: { type: String, default: "" },
      sessionId: { type: String, default: "" },
      checkedAt: { type: Date, default: null },
      verifiedFirstName: { type: String, default: "" },
      verifiedLastName: { type: String, default: "" },
    },

    postal: {
      status: { type: String, default: "" },
      trackingNumber: { type: String, default: "" },
      dispatchedAt: { type: Date, default: null },
      dispatchEmailSentAt: { type: Date, default: null },
    },

    fulfilmentChecklist: {
      paymentChecked: {
        type: Boolean,
        default: false,
      },
      stockChecked: {
        type: Boolean,
        default: false,
      },
      packed: {
        type: Boolean,
        default: false,
      },
      labelReady: {
        type: Boolean,
        default: false,
      },
      customerNotified: {
        type: Boolean,
        default: false,
      },
    },

    emailNotifications: {
      orderConfirmationSent: {
        type: Boolean,
        default: false,
      },
      orderConfirmationSentAt: {
        type: Date,
        default: null,
      },
      shippingEmailSent: {
        type: Boolean,
        default: false,
      },
      shippingEmailSentAt: {
        type: Date,
        default: null,
      },
      lastOrderEmailError: {
        type: String,
        default: "",
      },
      lastShippingEmailError: {
        type: String,
        default: "",
      },
      abandonedReminderSent: {
        type: Boolean,
        default: false,
      },
      abandonedReminderSentAt: {
        type: Date,
        default: null,
      },
      abandonedReminderOptOut: {
        type: Boolean,
        default: false,
      },
      lastAbandonedReminderError: {
        type: String,
        default: "",
      },
      abandonedReminderAttempts: {
        type: Number,
        default: 0,
      },
      abandonedReminderSkipped: {
        type: Boolean,
        default: false,
      },
    },

    royalMail: {
      synced: {
        type: Boolean,
        default: false,
      },
      orderIdentifier: {
        type: String,
        default: "",
      },
      orderReference: {
        type: String,
        default: "",
      },
      trackingNumber: {
        type: String,
        default: "",
      },
      syncStatus: {
        type: String,
        enum: ["not_sent", "sent", "failed"],
        default: "not_sent",
      },
      syncError: {
        type: String,
        default: "",
      },
      syncedAt: {
        type: Date,
        default: null,
      },
      labelGenerated: {
        type: Boolean,
        default: false,
      },
      labelPath: {
        type: String,
        default: "",
      },
      labelGeneratedAt: {
        type: Date,
        default: null,
      },
      labelError: {
        type: String,
        default: "",
      },
    },

    parcel2go: {
      serviceSlug: { type: String, default: "" },
      serviceName: { type: String, default: "" },
      quotedPrice: { type: Number, default: null },
      orderId: { type: String, default: "" },
      hash: { type: String, default: "" },
      orderLineId: { type: String, default: "" },
      orderLineHash: { type: String, default: "" },
      syncStatus: { type: String, enum: ["not_sent", "sent", "failed"], default: "not_sent" },
      syncError: { type: String, default: "" },
      syncedAt: { type: Date, default: null },
      labelGenerated: { type: Boolean, default: false },
      labelPath: { type: String, default: "" },
      labelGeneratedAt: { type: Date, default: null },
      labelError: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
