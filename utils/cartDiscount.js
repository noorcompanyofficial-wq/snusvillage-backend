const DiscountCode = require("../models/DiscountCode");
const PromoRedemption = require("../models/PromoRedemption");
const {
  VALY50_CODE,
  normalizePromoEmail,
  normalizePromoPhone,
} = require("./valy50");

function productMatchesDiscount(item, discount) {
  const product = item.product;
  if (!product) return false;

  const appliesToBrand = String(discount.appliesToBrand || "").trim().toLowerCase();
  const appliesToCategory = String(discount.appliesToCategory || "").trim().toLowerCase();

  if (appliesToBrand && String(product.brand || "").trim().toLowerCase() !== appliesToBrand) {
    return false;
  }

  if (appliesToCategory && String(product.category || "").trim().toLowerCase() !== appliesToCategory) {
    return false;
  }

  return true;
}

async function findPromoRedemption(code, identity) {
  const email = normalizePromoEmail(identity?.email);
  const phone = normalizePromoPhone(identity?.phone);
  const userId = identity?.userId || null;
  const clauses = [];

  if (email) clauses.push({ email });
  if (phone) clauses.push({ phone });
  if (userId) clauses.push({ user: userId });
  if (!clauses.length) return null;

  return PromoRedemption.findOne({ code, $or: clauses }).lean();
}

async function recordPromoRedemption(order) {
  const code = String(order?.discount?.code || "").trim().toUpperCase();
  if (!code) return;

  const discount = await DiscountCode.findOne({ code }).select("oncePerCustomer").lean();
  if (!discount?.oncePerCustomer) return;

  const existingForOrder = await PromoRedemption.findOne({ order: order._id }).lean();
  if (existingForOrder) return;

  try {
    await PromoRedemption.create({
      code,
      email: normalizePromoEmail(order.customer?.email),
      phone: normalizePromoPhone(order.customer?.phone),
      user: order.user || null,
      order: order._id,
      amount: Number(order.discount?.amount || 0),
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }
}

async function calculateDiscountForCart(cart, code, identity = {}) {
  const cleanCode = String(code || "").trim().toUpperCase();
  const items = cart?.items || [];

  if (!cleanCode) {
    return {
      ok: true,
      code: "",
      discount: null,
      discountAmount: 0,
      message: "",
    };
  }

  const subtotal = items.reduce((sum, item) => {
    const price = item.priceAtTime || item.product?.price || 0;
    return sum + price * item.quantity;
  }, 0);

  const discount = await DiscountCode.findOne({ code: cleanCode }).lean();

  if (!discount) {
    return {
      ok: false,
      code: cleanCode,
      discount: null,
      discountAmount: 0,
      message: "That promo code was not found.",
    };
  }

  if (!discount.isActive) {
    return {
      ok: false,
      code: cleanCode,
      discount,
      discountAmount: 0,
      message: cleanCode === VALY50_CODE
        ? "VALY50 is switched off at the moment."
        : "Discount code is not active.",
    };
  }

  if (discount.expiresAt && new Date(discount.expiresAt) < new Date()) {
    return {
      ok: false,
      code: cleanCode,
      discount,
      discountAmount: 0,
      message: "Discount code has expired.",
    };
  }

  if (discount.usageLimit > 0 && discount.usedCount >= discount.usageLimit) {
    return {
      ok: false,
      code: cleanCode,
      discount,
      discountAmount: 0,
      message: "Discount code usage limit has been reached.",
    };
  }

  if (subtotal < Number(discount.minimumSpend || 0)) {
    return {
      ok: false,
      code: cleanCode,
      discount,
      discountAmount: 0,
      message: `Minimum spend for this code is £${Number(discount.minimumSpend || 0).toFixed(2)}.`,
    };
  }

  const restricted = Boolean(discount.appliesToBrand || discount.appliesToCategory);

  const discountableSubtotal = items.reduce((sum, item) => {
    if (restricted && !productMatchesDiscount(item, discount)) {
      return sum;
    }

    const price = item.priceAtTime || item.product?.price || 0;
    return sum + price * item.quantity;
  }, 0);

  if (restricted && discountableSubtotal <= 0) {
    return {
      ok: false,
      code: cleanCode,
      discount,
      discountAmount: 0,
      message: cleanCode === VALY50_CODE
        ? "VALY50 is 50% off Ignite vapes only. Add an Ignite kit or pods — it does not apply to nicotine pouch cans."
        : "This discount does not apply to the products in your cart.",
    };
  }

  if (discount.oncePerCustomer) {
    const prior = await findPromoRedemption(cleanCode, identity);
    if (prior) {
      return {
        ok: false,
        code: cleanCode,
        discount,
        discountAmount: 0,
        message: cleanCode === VALY50_CODE
          ? "VALY50 has already been used with this email, phone or account."
          : "This discount code has already been used.",
      };
    }
  }

  let discountAmount = 0;

  if (discount.type === "percentage") {
    discountAmount = discountableSubtotal * (Number(discount.value || 0) / 100);
  } else {
    discountAmount = Math.min(Number(discount.value || 0), discountableSubtotal);
  }

  discountAmount = Math.round(Math.max(0, Math.min(discountAmount, subtotal)) * 100) / 100;

  return {
    ok: true,
    code: cleanCode,
    discount,
    discountAmount,
    message: "Discount applied.",
  };
}

module.exports = {
  calculateDiscountForCart,
  recordPromoRedemption,
};
