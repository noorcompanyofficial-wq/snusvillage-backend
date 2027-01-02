const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  birthDate: Date,
  phone: { type: String, default: "" },

  email: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
  },

  password: String,

  role: {
    type: String,
    enum: ["user", "owner", "admin", "manager", "fulfilment", "support", "product_manager"],
    default: "user",
  },

  traderStatus: {
    type: String,
    enum: ["none", "pending", "approved", "rejected"],
    default: "none",
  },

  isVerified: { type: Boolean, default: false },

  diditSessionId: { type: String, default: null },
  diditStatus: { type: String, default: "not_started" },
  isAgeVerified: { type: Boolean, default: false },
  ageVerifiedAt: { type: Date, default: null },

  yotiAgeCheck: {
    status: { type: String, default: "" },
    method: { type: String, default: "" },
    sessionId: { type: String, default: "" },
    checkedAt: { type: Date, default: null },
    verifiedFirstName: { type: String, default: "" },
    verifiedLastName: { type: String, default: "" },
    revokedAt: { type: Date, default: null },
  },

  // DIDIT KYC
  didit: {
    sessionId: String,
    workflowId: String,
    status: {
      type: String,
      enum: [
        "Not Started",
        "In Progress",
        "Awaiting User",
        "In Review",
        "Approved",
        "Declined",
        "Resubmitted",
        "Abandoned",
        "Expired",
        "Kyc Expired",
      ],
      default: "Not Started",
    },
    verified: { type: Boolean, default: false },
    verifiedAt: Date,
    declinedAt: Date,
    lastWebhookAt: Date,
    decision: mongoose.Schema.Types.Mixed,
    metadata: mongoose.Schema.Types.Mixed,
  },

  //  VERIFY
  verifyCode: String,
  verifyCodeExpire: Date,

  //  RESET PASSWORD
  resetCode: String,
  resetCodeExpire: Date,

  //  SECURITY
  loginAttempts: { type: Number, default: 0 },
  lockUntil: Date,

  //  AUTH
  refreshToken: String,

  //  DEVICE TRACKING
  device: String,
  ip: String,

  //  RESEND COOLDOWN
  suspiciousIPs: [String],
  blockedIPs: [String],
  lastResend: Date,

  // ADMIN NOTES
  adminNotes: {
    type: String,
    default: "",
  },

  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],

  // LOYALTY POINTS — 5 points per can bought, 100 points = £1 off.
  // Movements are logged in the LoyaltyTransaction collection.
  loyaltyPoints: { type: Number, default: 0 },

  notificationPrefs: {
    orderUpdates: { type: Boolean, default: true },
    marketingEmails: { type: Boolean, default: false },
  },

  deletionRequestedAt: { type: Date, default: null },
});

module.exports = mongoose.model("User", userSchema);
