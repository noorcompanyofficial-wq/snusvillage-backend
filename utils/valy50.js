const DiscountCode = require("../models/DiscountCode");

const VALY50_CODE = "VALY50";

function normalizePromoPhone(phone) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) digits = `44${digits.slice(1)}`;
  return digits;
}

function normalizePromoEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function discountIdentityFromRequest(req) {
  const user = req?.session?.user || req?.user || {};
  const body = req?.body || {};
  const customer = body.customer && typeof body.customer === "object" ? body.customer : {};

  return {
    email: normalizePromoEmail(body.email || customer.email || user.email),
    phone: normalizePromoPhone(body.phone || customer.phone || user.phone),
    userId: user._id || user.id || null,
  };
}

async function ensureValy50(connection) {
  if (!connection || connection.readyState !== 1) {
    return { ready: false };
  }

  const existing = await DiscountCode.findOne({ code: VALY50_CODE });
  if (!existing) {
    await DiscountCode.create({
      code: VALY50_CODE,
      description: "50% off Ignite vapes for concert visitors. Once per customer.",
      type: "percentage",
      value: 50,
      minimumSpend: 0,
      usageLimit: 0,
      appliesToBrand: "IGNITE",
      appliesToCategory: "",
      expiresAt: null,
      isActive: true,
      isWelcomeDiscount: false,
      oncePerCustomer: true,
    });
    return { ready: true, created: true };
  }

  existing.type = "percentage";
  existing.value = 50;
  existing.appliesToBrand = "IGNITE";
  existing.appliesToCategory = "";
  existing.expiresAt = null;
  existing.isWelcomeDiscount = false;
  existing.oncePerCustomer = true;
  if (!existing.description) {
    existing.description = "50% off Ignite vapes for concert visitors. Once per customer.";
  }
  await existing.save();
  return { ready: true, created: false, active: existing.isActive };
}

module.exports = {
  VALY50_CODE,
  normalizePromoPhone,
  normalizePromoEmail,
  discountIdentityFromRequest,
  ensureValy50,
};
