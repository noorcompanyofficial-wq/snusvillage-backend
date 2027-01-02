const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Cart = require("../models/cart");
const Order = require("../models/order");
const Product = require("../models/Products");
const DiscountCode = require("../models/DiscountCode");
const { calculateDiscountForCart, recordPromoRedemption } = require("../utils/cartDiscount");
const { VALY50_CODE, discountIdentityFromRequest } = require("../utils/valy50");
const { mixAndMatchFor, MIX_AND_MATCH_TIERS, totalCans } = require("../utils/mixAndMatch");
const { deliveryFlags } = require("../utils/deliveryFlags");
const { cartHasIgnite, postalFeeFor, checkPostalAddress, IGNITE_MESSAGE, POSTAL_LABEL } = require("../utils/postalDelivery");
const {
  bahrainCartProblem,
  bahrainCartEligible,
  isBahrainPhone,
  isInternationalPhone,
  bahrainAddressFromBody,
  bahrainAddressOk,
  formatBahrainAddress,
  CUSTOMS_NOTICE,
  FEE_UNSET_MESSAGE,
  YOTI_REQUIRED_MESSAGE,
  PHONE_MESSAGE,
  ADDRESS_MESSAGE,
  BAHRAIN_COUNTRY,
} = require("../utils/bahrainDelivery");
const {
  yotiConfigured,
  passStillValid,
  namesMatch,
  createYotiSession,
  getYotiResult,
  hostedUrl,
  resultRecord,
} = require("../utils/yotiAge");
const {
  handDeliveryFeeFor,
  totalCansInCart,
  checkHandDelivery,
  HAND_DELIVERY_LABEL,
  OUTSIDE_RADIUS_MESSAGE,
  INVALID_POSTCODE_MESSAGE,
} = require("../utils/handDelivery");
const StoreSettings = require("../models/StoreSettings");
const Address = require("../models/Address");
const User = require("../models/User");
const {
    awardPointsForOrder,
    redeemPoints,
    restorePointsForOrder,
    POINTS_PER_POUND,
} = require("../utils/loyalty");
const { sendOrderToRoyalMail } = require("../utils/royalMail");
const { sendOrderEmails } = require("../utils/orderEmails");
const {
  createHostedCheckout,
  createExpressCheckout,
  getCheckoutStatus,
} = require("../utils/sumup");
const { isHiddenProduct } = require("../utils/hiddenProducts");
const { recordFunnelEvent } = require("../utils/funnel");
const CheckoutReminderOptOut = require("../models/CheckoutReminderOptOut");
const { reminderToken, restoreToken, tokensMatch } = require("../utils/abandonedCheckout");

const defaultCheckoutSettings = {
  deliveryPrice: 0,
  freeDeliveryThreshold: 0,
  checkoutNotice: "You Will Be Redirected To SumUp To Complete Your Card Payment Securely.",
  clickCollectBranch: "Edgware Road",
  clickCollectAddress: "SNUS VILLAGE, EDGWARE ROAD, TYBURNIA, London, W2 2HX",
  clickCollectCity: "London",
  clickCollectPostcode: "W2 2HX",
};

async function getCheckoutStoreSettings() {
  if (StoreSettings.db.readyState !== 1) {
    return defaultCheckoutSettings;
  }

  const settings = await StoreSettings.findOne({ key: "store" }).lean();

  return {
    ...defaultCheckoutSettings,
    ...(settings || {}),
  };
}

function getUserId(req) {
  return req.session?.user?._id || req.user?._id || null;
}

async function getCart(req) {
  const userId = getUserId(req);
  const sessionId = req.session?.cartId;

  if (!userId && !sessionId) {
    return null;
  }

  const query = userId ? { user: userId } : { sessionId };

  const cart = await Cart.findOne(query).populate("items.product");
  if (cart?.items) {
    cart.items = cart.items.filter((item) => item.product && !isHiddenProduct(item.product));
  }
  return cart;
}

function getFreeShippingThreshold() {
  return Number(process.env.FREE_SHIPPING_THRESHOLD || 10);
}

function getStandardShippingFee() {
  return Number(process.env.STANDARD_SHIPPING_FEE || 1.99);
}

function getNextDayShippingFee() {
  return Number(process.env.NEXT_DAY_SHIPPING_FEE || 4.99);
}

function getNextDayDeliveryCutoff() {
  return process.env.NEXT_DAY_DELIVERY_CUTOFF || "4:30pm";
}

function usesParcel2Go() {
  return String(process.env.SHIPPING_PROVIDER || "royal_mail").toLowerCase() === "parcel2go";
}

function getParcel2GoCheckoutLabel() {
  return process.env.PARCEL2GO_CHECKOUT_LABEL || "Evri ParcelShop Delivery (via Parcel2Go)";
}

function getDeliveryServiceLabel(fulfilmentMethod, deliveryService, courierName = "") {
  if (fulfilmentMethod === "click_collect") return "Pay and Collect — Edgware Road";
  if (deliveryService === "bahrain") {
    return courierName ? `Bahrain delivery — ${courierName}` : "Bahrain delivery";
  }
  if (deliveryService === "postal") return POSTAL_LABEL;
  return HAND_DELIVERY_LABEL;
}

function calculateCartTotals(cart, fulfilmentMethod = "delivery", deliveryService = "standard", bahrainFee = null) {
  const subtotal = cart.items.reduce((sum, item) => {
    const price = item.priceAtTime || item.product?.price || 0;
    return sum + price * item.quantity;
  }, 0);

  const freeShippingThreshold = getFreeShippingThreshold();
  const standardShippingFee = getStandardShippingFee();
  const nextDayShippingFee = getNextDayShippingFee();

  let shipping = 0;

  if (fulfilmentMethod !== "click_collect") {
    if (deliveryService === "postal") {
      shipping = postalFeeFor(cart);
    } else if (deliveryService === "bahrain") {
      shipping = Number.isFinite(Number(bahrainFee)) ? Number(bahrainFee) : 0;
    } else {
      // Hand Delivery: £4.99 for any order size, free when the cart holds 100+ cans.
      shipping = handDeliveryFeeFor(totalCansInCart(cart));
    }
  }

  const total = subtotal + shipping;

  return {
    subtotal,
    shipping,
    total,
    freeShippingThreshold,
    standardShippingFee,
    nextDayShippingFee,
    nextDayDeliveryCutoff: getNextDayDeliveryCutoff(),
  };
}

async function calculateCheckoutTotals(req, cart, fulfilmentMethod = "delivery", deliveryService = "standard", bahrainFee = null) {
  const { subtotal, shipping, freeShippingThreshold, standardShippingFee, nextDayShippingFee, nextDayDeliveryCutoff } =
    calculateCartTotals(cart, fulfilmentMethod, deliveryService, bahrainFee);
  const discountResult = await calculateDiscountForCart(
    cart,
    req.session.checkoutDiscountCode,
    discountIdentityFromRequest(req)
  );

  if (!discountResult.ok) {
    req.session.checkoutDiscountCode = "";
  }

  // Mix & Match bulk discount: automatic, based on total cans in the cart.
  const mixAndMatch = mixAndMatchFor(cart);
  const codeDiscountAmount = discountResult.ok ? discountResult.discountAmount : 0;
  const discountAmount = Number((codeDiscountAmount + mixAndMatch.amount).toFixed(2));

  // Loyalty points: whole pounds only (100 points = £1), capped by the
  // customer's balance and by what is left to pay on this order.
  let loyalty = null;
  const loyaltyUserId = getUserId(req);
  const wantedPounds = Math.max(0, Math.floor(Number(req.session?.loyaltyPounds || 0)));
  if (loyaltyUserId) {
    const loyaltyUser = await User.findById(loyaltyUserId).select("loyaltyPoints").lean();
    const balance = Math.max(0, Math.floor(Number(loyaltyUser?.loyaltyPoints || 0)));
    const balancePounds = Math.floor(balance / POINTS_PER_POUND);
    const remaining = Math.max(0, subtotal + shipping - discountAmount);
    const appliedPounds = Math.min(wantedPounds, balancePounds, Math.floor(remaining));
    loyalty = {
      balance,
      balancePounds,
      wantedPounds,
      appliedPounds,
      pointsDiscount: appliedPounds,
      pointsUsed: appliedPounds * POINTS_PER_POUND,
    };
  } else if (req.session) {
    req.session.loyaltyPounds = 0;
  }

  const total = Math.max(0, subtotal + shipping - discountAmount - (loyalty ? loyalty.pointsDiscount : 0));

  return {
    subtotal,
    shipping,
    discountAmount,
    loyalty,
    mixAndMatch,
    total,
    discountResult,
    freeShippingThreshold,
    standardShippingFee,
    nextDayShippingFee,
    nextDayDeliveryCutoff,
  };
}

async function refreshCartForExpressCheckout(cart) {
  for (const item of cart.items) {
    if (!item.product?._id) {
      throw new CheckoutError("One of your cart items is no longer available.", 409, "/cart");
    }

    const freshProduct = await Product.findById(item.product._id);

    if (!freshProduct || freshProduct.stock < item.quantity || isHiddenProduct(freshProduct)) {
      throw new CheckoutError("One of your cart items is no longer available.", 409, "/cart");
    }

    item.product = freshProduct;
    item.priceAtTime =
      freshProduct.discountPrice && freshProduct.discountPrice > 0
        ? freshProduct.discountPrice
        : freshProduct.price;
  }

  return cart;
}

async function createExpressQuote(
  req,
  deliveryService = "standard",
  productId = "",
  requestedQuantity = 1
) {
  // Postal delivery was removed on 3 Dec 2026 — the only delivery is
  // Hand Delivery. Older clients may still send "standard"; treat it
  // as hand delivery.
  if (deliveryService === "standard") deliveryService = "hand_delivery";
  if (deliveryService !== "hand_delivery") {
    throw new CheckoutError("Please choose Hand Delivery within 2 miles of Edgware Road, or Pay and Collect at Edgware Road.");
  }

  let cart;
  let totals;

  if (productId) {
    const product = await Product.findById(productId);
    const quantity = Number.parseInt(requestedQuantity, 10);

    if (!product || product.isActive === false || isHiddenProduct(product)) {
      throw new CheckoutError("This product is no longer available.", 409);
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.stock) {
      throw new CheckoutError("The selected quantity is no longer available.", 409);
    }

    const price =
      product.discountPrice && product.discountPrice > 0
        ? product.discountPrice
        : product.price;
    cart = { items: [{ product, quantity, priceAtTime: price }] };
    const cartTotals = calculateCartTotals(cart, "delivery", deliveryService);
    const mm = mixAndMatchFor(cart);
    totals = {
      ...cartTotals,
      mixAndMatch: mm,
      total: Math.max(0, cartTotals.total - mm.amount),
      discountAmount: mm.amount,
      discountResult: {
        ok: true,
        code: "",
        discount: null,
        discountAmount: 0,
      },
    };
  } else {
    cart = await getCart(req);

    if (!cart?.items?.length) {
      throw new CheckoutError("Your cart is empty.", 409, "/cart");
    }

    await refreshCartForExpressCheckout(cart);
    totals = await calculateCheckoutTotals(req, cart, "delivery", deliveryService);
  }

  if (!totals.discountResult.ok) {
    throw new CheckoutError(totals.discountResult.message);
  }

  const baseAfterDiscount = Math.max(0, totals.subtotal - totals.discountAmount);
  const shippingOptions = [
    {
      id: "hand_delivery",
      label: "Hand Delivery",
      description: totals.shipping === 0 ? "Free — 100+ cans" : "Within 2 miles of Edgware Road",
      amount: { currency: "GBP", value: totals.shipping.toFixed(2) },
      selected: true,
    },
  ];

  return {
    cart,
    totals,
    deliveryService,
    response: {
      success: true,
      currency: "GBP",
      subtotal: totals.subtotal.toFixed(2),
      discount: totals.discountAmount.toFixed(2),
      shippingOptions,
      total: {
        label: "Snus Village",
        amount: {
          currency: "GBP",
          value: (baseAfterDiscount + totals.shipping).toFixed(2),
        },
      },
    },
  };
}

function extractRoyalMailError(data) {
  const failedOrder = data?.failedOrders?.[0];

  if (failedOrder?.errors?.length) {
    return failedOrder.errors
      .map((err) => err.errorMessage || err.message || JSON.stringify(err))
      .join(", ");
  }

  if (data?.message) {
    return data.message;
  }

  if (data?.errors?.length) {
    return data.errors
      .map((err) => err.errorMessage || err.message || JSON.stringify(err))
      .join(", ");
  }

  return "Royal Mail did not return an order identifier.";
}

async function syncOrderToRoyalMail(order) {
  try {
    const royalMailResult = await sendOrderToRoyalMail(order);

    console.log("Royal Mail result:", JSON.stringify(royalMailResult, null, 2));

    if (royalMailResult.ok) {
      const createdOrder =
        royalMailResult.data?.createdOrders?.[0] ||
        royalMailResult.data?.orders?.[0] ||
        null;

      if (createdOrder?.orderIdentifier) {
        order.royalMail = {
          ...order.royalMail,
          synced: true,
          orderIdentifier: String(createdOrder.orderIdentifier),
          orderReference: createdOrder.orderReference || "",
          trackingNumber: createdOrder.trackingNumber || "",
          syncStatus: "sent",
          syncError: "",
          syncedAt: new Date(),
        };
      } else {
        order.royalMail = {
          ...order.royalMail,
          synced: false,
          orderIdentifier: "",
          orderReference: "",
          trackingNumber: "",
          syncStatus: "failed",
          syncError: extractRoyalMailError(royalMailResult.data),
          syncedAt: null,
        };
      }
    } else {
      order.royalMail = {
        ...order.royalMail,
        synced: false,
        orderIdentifier: "",
        orderReference: "",
        trackingNumber: "",
        syncStatus: royalMailResult.skipped ? "not_sent" : "failed",
        syncError: royalMailResult.message || "Royal Mail sync failed",
        syncedAt: null,
      };
    }

    await order.save();
  } catch (royalMailError) {
    order.royalMail = {
      ...order.royalMail,
      synced: false,
      orderIdentifier: "",
      orderReference: "",
      trackingNumber: "",
      syncStatus: "failed",
      syncError: royalMailError.message,
      syncedAt: null,
    };

    await order.save();
  }
}

async function reduceStockForPaidOrder(order) {
  for (const item of order.items) {
    if (item.product) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }
  }
}

async function clearCartForPaidOrder(order) {
  if (!order.user && !order.sessionId) return;

  const cart = await Cart.findOne(
    order.user ? { user: order.user } : { sessionId: order.sessionId }
  );

  if (cart) {
    cart.items = [];
    await cart.save();
  }
}

async function finalisePaidOrder(order) {
  if (order.sumup?.fulfilmentFinalised) {
    return order;
  }

  // Both the browser redirect and the webhook can race to finalise the same
  // order, so atomically claim it first — only one caller proceeds.
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, "sumup.fulfilmentFinalised": { $ne: true } },
    { $set: { "sumup.fulfilmentFinalised": true } }
  );

  if (!claimed) {
    return order;
  }

  order.paymentStatus = "paid";
  order.orderStatus = order.orderStatus === "new" ? "processing" : order.orderStatus;
  order.sumup = {
    ...order.sumup,
    status: "PAID",
    paidAt: order.sumup?.paidAt || new Date(),
    error: "",
    fulfilmentFinalised: true,
  };

  await order.save();
  recordFunnelEvent("paid", { orderId: order._id, path: "/checkout" });

  await reduceStockForPaidOrder(order);

  await awardPointsForOrder(order);

  if (order.discount?.code) {
    await DiscountCode.findOneAndUpdate(
      { code: order.discount.code },
      { $inc: { usedCount: 1 } }
    );
    await recordPromoRedemption(order);
  }

  if (order.fulfilment?.method === "click_collect" || order.fulfilment?.deliveryService === "hand_delivery") {
    order.royalMail = {
      ...order.royalMail,
      synced: false,
      orderIdentifier: "",
      orderReference: "",
      trackingNumber: "",
      syncStatus: "not_sent",
      syncError: order.fulfilment?.method === "click_collect"
        ? "Click & Collect order - Royal Mail not required."
        : "Hand Delivery order - courier not required.",
      syncedAt: null,
    };

    await order.save();
  } else {
    if (String(process.env.SHIPPING_PROVIDER || "royal_mail").toLowerCase() !== "parcel2go") {
      await syncOrderToRoyalMail(order);
    }
  }

  try {
    const emailResults = await sendOrderEmails(order);
    console.log("Order email results:", JSON.stringify(emailResults, null, 2));

    order.emailNotifications = {
      ...order.emailNotifications,
      orderConfirmationSent: Boolean(emailResults.customer?.ok),
      orderConfirmationSentAt: emailResults.customer?.ok ? new Date() : order.emailNotifications?.orderConfirmationSentAt || null,
      lastOrderEmailError: emailResults.customer?.ok ? "" : emailResults.customer?.message || "",
    };

    await order.save();
  } catch (emailError) {
    console.log("Order email error:", emailError.message);
    order.emailNotifications = {
      ...order.emailNotifications,
      lastOrderEmailError: emailError.message,
    };
    await order.save();
  }

  if (order.sumup?.clearCartOnPayment !== false) {
    await clearCartForPaidOrder(order);
  }

  return order;
}

class CheckoutError extends Error {
  constructor(message, status = 400, redirectTo = "/checkout") {
    super(message);
    this.status = status;
    this.redirectTo = redirectTo;
  }
}

function requireCheckoutField(value, message) {
  if (typeof value !== "string" || !value.trim()) {
    throw new CheckoutError(message);
  }
}

function isCheckoutEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 120;
}

async function currentAgeCheck(req, names = {}) {
  const userId = getUserId(req);
  if (userId) {
    const user = await User.findById(userId).select("yotiAgeCheck").lean();
    if (passStillValid(user?.yotiAgeCheck)) {
      const record = user.yotiAgeCheck;
      const checkingName = Boolean(names.firstName || names.lastName);
      if (
        !checkingName ||
        namesMatch(record.verifiedFirstName, record.verifiedLastName, names.firstName, names.lastName)
      ) {
        req.session.yotiAgeCheck = record;
        return record;
      }
      return { ...record, nameMismatch: true };
    }
  }

  // Guests verify each order. A session pass is only reused for the current checkout.
  if (!userId && passStillValid(req.session?.yotiAgeCheck) && req.session?.yotiGuestCheckout) {
    return req.session.yotiAgeCheck;
  }
  return null;
}

async function prepareOrder(req) {
  const cart = await getCart(req);

  if (!cart || !cart.items || cart.items.length === 0) {
    throw new CheckoutError("Your cart is empty.", 409, "/cart");
  }

  if (req.body.ageConfirm !== "yes") {
    throw new CheckoutError("You must confirm you are 18+ before placing an order.");
  }

  requireCheckoutField(req.body.email, "Please enter your email address.");
  requireCheckoutField(req.body.firstName, "Please enter your first name.");
  requireCheckoutField(req.body.lastName, "Please enter your last name.");
  requireCheckoutField(req.body.phone, "Please enter your phone number.");
  if (!isCheckoutEmail(req.body.email.trim())) {
    throw new CheckoutError("Please enter a valid email address.");
  }
  if (!isInternationalPhone(req.body.phone)) {
    throw new CheckoutError("Please enter a phone number, including the country code.");
  }

  for (const item of cart.items) {
    if (!item.product || !item.product._id) {
      throw new CheckoutError("One of your cart items is no longer available.", 409, "/cart");
    }

    const freshProduct = await Product.findById(item.product._id);

    if (!freshProduct || freshProduct.stock < item.quantity || isHiddenProduct(freshProduct)) {
      throw new CheckoutError("One of your cart items is no longer available.", 409, "/cart");
    }
  }

  if (!["delivery", "click_collect"].includes(req.body.fulfilmentMethod)) {
    throw new CheckoutError("Please select a valid fulfilment method.");
  }

  const fulfilmentMethod = req.body.fulfilmentMethod;
  const isClickCollect = fulfilmentMethod === "click_collect";

  const settings = await getCheckoutStoreSettings();
  const flags = deliveryFlags(settings);
  const country = String(req.body.country || "United Kingdom").trim();
  const wantsBahrain = !isClickCollect && flags.bahrainEnabled && country === BAHRAIN_COUNTRY;
  const wantsPostal = !isClickCollect && !wantsBahrain && req.body.deliveryService === "postal";

  if (!isClickCollect && !wantsPostal && !wantsBahrain && !["standard", "hand_delivery"].includes(req.body.deliveryService)) {
    throw new CheckoutError("Please choose Hand Delivery within 2 miles of Edgware Road, or Pay and Collect at Edgware Road.");
  }

  if (wantsPostal) {
    if (!flags.postalEnabled) {
      throw new CheckoutError("Please choose Hand Delivery within 2 miles of Edgware Road, or Pay and Collect at Edgware Road.");
    }
    if (cartHasIgnite(cart)) {
      throw new CheckoutError(IGNITE_MESSAGE);
    }
  }

  if (wantsBahrain) {
    if (!flags.postalEnabled && !flags.bahrainEnabled) {
      throw new CheckoutError("Please choose Hand Delivery within 2 miles of Edgware Road, or Pay and Collect at Edgware Road.");
    }
    const cartProblem = bahrainCartProblem(cart);
    if (cartProblem) throw new CheckoutError(cartProblem);
    if (flags.bahrainShippingFee == null) throw new CheckoutError(FEE_UNSET_MESSAGE);
    if (!flags.yotiEnabled || !yotiConfigured()) throw new CheckoutError(YOTI_REQUIRED_MESSAGE);
    if (!isBahrainPhone(req.body.phone)) throw new CheckoutError(PHONE_MESSAGE);
  }

  if (!flags.bahrainEnabled && country && country !== "United Kingdom") {
    throw new CheckoutError("Please choose a United Kingdom delivery address, or Pay and Collect at Edgware Road.");
  }

  const deliveryService = isClickCollect ? "standard" : wantsBahrain ? "bahrain" : wantsPostal ? "postal" : "hand_delivery";
  const { subtotal, shipping, discountAmount, total, discountResult, loyalty } =
    await calculateCheckoutTotals(req, cart, fulfilmentMethod, deliveryService, flags.bahrainShippingFee);

  if (!discountResult.ok) {
    throw new CheckoutError(discountResult.message);
  }

  const needsYoti = flags.yotiEnabled || wantsBahrain;
  if (needsYoti) {
    const ageRecord = await currentAgeCheck(req, {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
    });
    if (ageRecord?.nameMismatch) {
      throw new CheckoutError("The name on this order does not match the name on your saved age check. Please complete a new Yoti age check.");
    }
    if (!passStillValid(ageRecord)) {
      throw new CheckoutError("Please complete the Yoti age check before payment.");
    }
    req.ageCheckRecord = ageRecord;
  }

  let bahrainAddress = null;
  if (!isClickCollect) {
    if (wantsBahrain) {
      bahrainAddress = bahrainAddressFromBody(req.body);
      if (!bahrainAddressOk(bahrainAddress)) throw new CheckoutError(ADDRESS_MESSAGE);
    } else {
      requireCheckoutField(req.body.address, "Please enter your delivery address.");
      requireCheckoutField(req.body.city, "Please enter your delivery city.");
      requireCheckoutField(req.body.postcode, "Please enter your delivery postcode.");

      if (wantsPostal) {
        const postalCheck = await checkPostalAddress(req.body.postcode);
        if (!postalCheck.ok) throw new CheckoutError(postalCheck.message);
      } else {
        const handCheck = await checkHandDelivery(req.body.postcode);
        if (!handCheck.ok) {
          throw new CheckoutError(
            handCheck.reason === "invalid_postcode" ? INVALID_POSTCODE_MESSAGE : OUTSIDE_RADIUS_MESSAGE
          );
        }
      }
    }
  }

  const orderItems = cart.items
    .filter((item) => item.product)
    .map((item) => {
      const price = item.priceAtTime || item.product.price || 0;

      return {
        product: item.product._id,
        name: item.product.name,
        brand: item.product.brand,
        image: item.product.images?.[0] || "",
        quantity: item.quantity,
        price,
      };
    });

  const order = await Order.create({
    user: getUserId(req),
    sessionId: req.session?.cartId || "",
    customer: {
      email: String(req.body.email).trim(),
      firstName: String(req.body.firstName).trim(),
      lastName: String(req.body.lastName).trim(),
      phone: String(req.body.phone).trim(),
    },
    delivery: {
      country: isClickCollect ? "United Kingdom" : wantsBahrain ? BAHRAIN_COUNTRY : "United Kingdom",
      address: isClickCollect
        ? (settings.clickCollectAddress || "SNUS VILLAGE, EDGWARE ROAD, TYBURNIA, London, W2 2HX")
        : wantsBahrain
          ? formatBahrainAddress(bahrainAddress)
          : String(req.body.address).trim(),
      city: isClickCollect
        ? (settings.clickCollectCity || "London")
        : wantsBahrain
          ? bahrainAddress.area
          : String(req.body.city).trim(),
      postcode: isClickCollect
        ? (settings.clickCollectPostcode || "W2 2HX")
        : wantsBahrain
          ? bahrainAddress.postcode
          : String(req.body.postcode).trim(),
      building: wantsBahrain ? bahrainAddress.building : "",
      road: wantsBahrain ? bahrainAddress.road : "",
      block: wantsBahrain ? bahrainAddress.block : "",
      area: wantsBahrain ? bahrainAddress.area : "",
    },
    billing: {
      country: String(req.body.billingCountry || "").trim(),
      address: String(req.body.billingAddress || "").trim(),
      city: String(req.body.billingCity || "").trim(),
      postcode: String(req.body.billingPostcode || "").trim(),
    },
    fulfilment: {
      method: fulfilmentMethod,
      deliveryService: isClickCollect ? "collection" : deliveryService,
      deliveryServiceLabel: getDeliveryServiceLabel(fulfilmentMethod, deliveryService, flags.bahrainCourierName),
      deliveryCutoff: "",
      collectionBranch: isClickCollect ? "Edgware Road" : "",
      collectionAddress: isClickCollect
        ? (settings.clickCollectAddress || "SNUS VILLAGE, EDGWARE ROAD, TYBURNIA, London, W2 2HX")
        : "",
      collectionDate: isClickCollect ? String(req.body.collectionDate || "").trim() : "",
    },
    items: orderItems,
    subtotal,
    shipping,
    discount: {
      code: discountResult.discount ? discountResult.code : "",
      type: discountResult.discount ? discountResult.discount.type : "",
      value: discountResult.discount ? discountResult.discount.value : 0,
      amount: discountAmount,
    },
    ageCheck: req.ageCheckRecord
      ? {
          status: req.ageCheckRecord.status,
          method: req.ageCheckRecord.method || "",
          sessionId: req.ageCheckRecord.sessionId || "",
          checkedAt: req.ageCheckRecord.checkedAt || null,
          verifiedFirstName: req.ageCheckRecord.verifiedFirstName || "",
          verifiedLastName: req.ageCheckRecord.verifiedLastName || "",
        }
      : undefined,
    postal: wantsPostal || wantsBahrain ? { status: "awaiting_dispatch" } : undefined,
    loyalty: {
      pointsRedeemed: loyalty ? loyalty.pointsUsed : 0,
      pointsDiscount: loyalty ? loyalty.pointsDiscount : 0,
      pointsEarned: 0,
      pointsAwarded: false,
      pointsReturned: false,
    },
    total,
    paymentStatus: "pending",
    orderStatus: "new",
  });

  if (loyalty && loyalty.pointsUsed > 0) {
    const redeemed = await redeemPoints(order.user, loyalty.pointsUsed, order._id);
    if (!redeemed) {
      order.paymentStatus = "failed";
      await order.save();
      throw new CheckoutError("Your loyalty points balance changed. Please try again.");
    }
  }

  if (req.session) {
    req.session.loyaltyPounds = 0;
    if (!getUserId(req)) {
      req.session.yotiAgeCheck = null;
      req.session.yotiGuestCheckout = false;
    }
  }

  return order;
}

router.get("/", async (req, res, next) => {
  try {
    const cart = await getCart(req);

    if (!cart || !cart.items || cart.items.length === 0) {
      return res.redirect("/cart");
    }

    recordFunnelEvent("checkout_started", { path: "/checkout" }, req);

    const settings = await getCheckoutStoreSettings();
    const flags = deliveryFlags(settings);
    const ageCheck = flags.yotiEnabled || flags.bahrainEnabled ? await currentAgeCheck(req) : null;
    const { subtotal, shipping, discountAmount, mixAndMatch, total, discountResult, loyalty, freeShippingThreshold, standardShippingFee, nextDayShippingFee, nextDayDeliveryCutoff } =
      await calculateCheckoutTotals(req, cart, "delivery");

    const savedAddresses = req.session?.user?._id
      ? await Address.find({ user: req.session.user._id }).sort({ isDefault: -1, createdAt: -1 }).lean()
      : [];

    res.render("checkout/checkout", {
      layout: "layouts/checkout-layout",
      title: "Checkout",
      cart,
      savedAddresses,
      subtotal,
      shipping,
      discountAmount,
      mixAndMatch,
      total,
      discountResult,
      loyalty,
      appliedDiscountCode: req.session.checkoutDiscountCode || "",
      checkoutSettings: settings,
      freeShippingThreshold,
      standardShippingFee,
      nextDayShippingFee,
      nextDayDeliveryCutoff,
      sumupPublicKey: process.env.SUMUP_PUBLIC_KEY || "",
      googlePayMerchantId: process.env.GOOGLE_PAY_MERCHANT_ID || "",
      shippingProvider: usesParcel2Go() ? "parcel2go" : "royal_mail",
      parcel2goCheckoutLabel: getParcel2GoCheckoutLabel(),
      postalEnabled: flags.postalEnabled,
      postalAvailable: flags.postalEnabled && !cartHasIgnite(cart),
      igniteBlocksPostal: flags.postalEnabled && cartHasIgnite(cart),
      postalFee: postalFeeFor(cart),
      pouchCanCount: totalCans(cart),
      bahrainEnabled: flags.bahrainEnabled,
      bahrainAvailable: flags.bahrainEnabled && bahrainCartEligible(cart) && flags.bahrainShippingFee != null,
      bahrainCartProblem: flags.bahrainEnabled ? bahrainCartProblem(cart) : "",
      bahrainFee: flags.bahrainShippingFee,
      bahrainCourierName: flags.bahrainCourierName,
      bahrainFeeUnset: flags.bahrainEnabled && flags.bahrainShippingFee == null,
      customsNotice: CUSTOMS_NOTICE,
      collectionHoldDays: flags.collectionHoldDays,
      yotiEnabled: flags.yotiEnabled,
      yotiConfigured: yotiConfigured(),
      yotiPassed: Boolean(ageCheck && !ageCheck.nameMismatch),
      yotiNameMismatch: Boolean(ageCheck?.nameMismatch),
      loggedIn: Boolean(getUserId(req)),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/apply-discount", async (req, res, next) => {
  const wantsJson = (req.get("Accept") || "").includes("application/json");

  try {
    const cart = await getCart(req);

    if (!cart || !cart.items || cart.items.length === 0) {
      if (wantsJson) return res.status(409).json({ success: false, message: "Your cart is empty." });
      return res.redirect("/cart");
    }

    const code = String(req.body.discountCode || "").trim().toUpperCase();
    const returnTo = req.body.returnTo === "/cart" ? "/cart" : "/checkout";

    if (!code) {
      if (wantsJson) return res.status(400).json({ success: false, message: "Please enter a discount code." });
      req.flash("error", "Please enter a promo code.");
      return res.redirect(returnTo);
    }

    const discountResult = await calculateDiscountForCart(cart, code, discountIdentityFromRequest(req));

    if (!discountResult.ok) {
      req.session.checkoutDiscountCode = "";
      if (wantsJson) return res.json({ success: false, message: discountResult.message });
      req.flash("error", discountResult.message);
      return res.redirect(returnTo);
    }

    req.session.checkoutDiscountCode = code;
    const appliedMessage = code === VALY50_CODE
      ? `VALY50 applied. You save £${discountResult.discountAmount.toFixed(2)} on Ignite vapes.`
      : `Discount code ${code} applied.`;

    if (wantsJson) {
      return res.json({
        success: true,
        message: appliedMessage,
        appliedDiscountCode: code,
        discountAmount: discountResult.discountAmount,
      });
    }

    req.flash("success", appliedMessage);
    res.redirect(returnTo);
  } catch (error) {
    if (wantsJson) {
      return res.status(500).json({ success: false, message: "Something went wrong applying the discount code." });
    }
    next(error);
  }
});

router.post("/remove-discount", (req, res) => {
  req.session.checkoutDiscountCode = "";

  if ((req.get("Accept") || "").includes("application/json")) {
    return res.json({ success: true, message: "Discount code removed." });
  }

  req.flash("success", "Discount code removed.");
  res.redirect(req.body.returnTo === "/cart" ? "/cart" : "/checkout");
});

router.post("/apply-points", async (req, res, next) => {
  try {
    if (!getUserId(req)) {
      req.flash("error", "Please log in to use your loyalty points.");
      return res.redirect("/checkout");
    }

    const pounds = Math.max(0, Math.floor(Number(req.body.pointsPounds || 0)));

    if (!pounds) {
      req.flash("error", "Enter how many pounds of points to use (100 points = £1).");
      return res.redirect("/checkout");
    }

    req.session.loyaltyPounds = pounds;
    req.flash("success", "Loyalty points applied.");
    res.redirect("/checkout");
  } catch (error) {
    next(error);
  }
});

router.post("/remove-points", (req, res) => {
  req.session.loyaltyPounds = 0;
  req.flash("success", "Loyalty points removed.");
  res.redirect("/checkout");
});

router.post("/express/quote", async (req, res) => {
  try {
    const countryCode = String(req.body.countryCode || "GB").toUpperCase();

    if (!["GB", "GBR"].includes(countryCode)) {
      throw new CheckoutError("Express delivery is currently available only in the United Kingdom.");
    }

    const quote = await createExpressQuote(
      req,
      req.body.deliveryService || "standard",
      req.body.productId || "",
      req.body.quantity || 1
    );
    return res.json(quote.response);
  } catch (error) {
    console.log("Express checkout quote error:", error.message);
    return res.status(error.status || 500).json({
      success: false,
      message:
        error instanceof CheckoutError
          ? error.message
          : "The cart total could not be calculated. Please continue to checkout.",
    });
  }
});

router.post("/express/create-order", async (req, res) => {
  let order;

  try {
    if (!process.env.SUMUP_PUBLIC_KEY) {
      throw new CheckoutError("Express checkout is not configured.", 503);
    }

    const customer = req.body.customer || {};
    const delivery = req.body.delivery || {};
    const countryCode = String(delivery.countryCode || "").toUpperCase();

    if (req.body.ageConfirm !== "yes" && req.body.ageConfirm !== true) {
      throw new CheckoutError("You must confirm you are 18+ before placing an order.");
    }

    const expressSettings = await getCheckoutStoreSettings();
    if (deliveryFlags(expressSettings).yotiEnabled) {
      const ageRecord = await currentAgeCheck(req, {
        firstName: customer.firstName,
        lastName: customer.lastName,
      });
      if (ageRecord?.nameMismatch || !passStillValid(ageRecord)) {
        throw new CheckoutError("Please complete the Yoti age check before payment.");
      }
    }

    requireCheckoutField(customer.email, "Your wallet did not provide an email address.");
    if (!isCheckoutEmail(customer.email.trim())) {
      throw new CheckoutError("Your wallet did not provide a valid email address.");
    }
    requireCheckoutField(customer.firstName, "Your wallet did not provide a first name.");
    requireCheckoutField(customer.lastName, "Your wallet did not provide a last name.");
    requireCheckoutField(customer.phone, "Your wallet did not provide a telephone number.");
    requireCheckoutField(delivery.address, "Your wallet did not provide a delivery address.");
    requireCheckoutField(delivery.city, "Your wallet did not provide a delivery city.");
    requireCheckoutField(delivery.postcode, "Your wallet did not provide a delivery postcode.");

    if (!["GB", "GBR"].includes(countryCode)) {
      throw new CheckoutError("Express delivery is currently available only in the United Kingdom.");
    }

    // Express orders are Hand Delivery too — same 2-mile check.
    const handCheck = await checkHandDelivery(delivery.postcode);
    if (!handCheck.ok) {
      throw new CheckoutError(
        handCheck.reason === "invalid_postcode" ? INVALID_POSTCODE_MESSAGE : OUTSIDE_RADIUS_MESSAGE
      );
    }

    const productId = String(req.body.productId || "").trim();
    const quote = await createExpressQuote(
      req,
      req.body.deliveryService || "standard",
      productId,
      req.body.quantity || 1
    );
    const { cart, totals, deliveryService } = quote;
    const attemptId = String(req.body.attemptId || "").trim();

    if (!/^[a-zA-Z0-9-]{16,80}$/.test(attemptId)) {
      throw new CheckoutError("The express checkout attempt was invalid.");
    }

    const existingOrder = await Order.findOne({
      "sumup.expressAttemptId": attemptId,
      paymentStatus: "pending",
    });

    if (existingOrder?.sumup?.checkoutId) {
      return res.json({
        success: true,
        checkoutId: existingOrder.sumup.checkoutId,
        orderId: existingOrder._id.toString(),
        returnUrl: `/checkout/sumup/return/${existingOrder._id}`,
      });
    }

    const orderItems = cart.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      brand: item.product.brand,
      image: item.product.images?.[0] || "",
      quantity: item.quantity,
      price: item.priceAtTime,
    }));

    order = await Order.create({
      user: getUserId(req),
      sessionId: req.session?.cartId || "",
      customer: {
        email: String(customer.email).trim(),
        firstName: String(customer.firstName).trim(),
        lastName: String(customer.lastName).trim(),
        phone: String(customer.phone).trim(),
      },
      delivery: {
        country: "United Kingdom",
        address: String(delivery.address).trim(),
        city: String(delivery.city).trim(),
        postcode: String(delivery.postcode).trim(),
      },
      fulfilment: {
        method: "delivery",
        deliveryService,
        deliveryServiceLabel: getDeliveryServiceLabel("delivery", deliveryService),
        deliveryCutoff: deliveryService === "next_day" ? getNextDayDeliveryCutoff() : "",
      },
      items: orderItems,
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      discount: {
        code: totals.discountResult.discount ? totals.discountResult.code : "",
        type: totals.discountResult.discount ? totals.discountResult.discount.type : "",
        value: totals.discountResult.discount ? totals.discountResult.discount.value : 0,
        amount: totals.discountAmount,
      },
      total: totals.total,
      paymentStatus: "pending",
      orderStatus: "new",
      sumup: {
        expressAttemptId: attemptId,
        clearCartOnPayment: !productId,
        fulfilmentFinalised: false,
      },
    });

    const sumupResult = await createExpressCheckout(order, req);
    const checkout = sumupResult.data;

    order.sumup = {
      ...order.sumup,
      checkoutId: checkout.id || "",
      checkoutReference: sumupResult.checkoutReference,
      checkoutUrl: "",
      status: checkout.status || "PENDING",
      error: "",
    };
    await order.save();

    return res.status(201).json({
      success: true,
      checkoutId: checkout.id,
      orderId: order._id.toString(),
      returnUrl: `/checkout/sumup/return/${order._id}`,
    });
  } catch (error) {
    if (order && !order.sumup?.checkoutId) {
      order.paymentStatus = "failed";
      order.sumup = {
        ...order.sumup,
        status: "failed",
        error: error.message,
      };
      await order.save();
      await restorePointsForOrder(order);
    }

    console.log("Express order error:", error.message);
    return res.status(error.status || 502).json({
      success: false,
      message:
        error instanceof CheckoutError
          ? `${error.message} Please continue to checkout.`
          : "Express payment could not be started. Please continue to checkout.",
    });
  }
});

router.post("/yoti/start", async (req, res) => {
  try {
    const settings = await getCheckoutStoreSettings();
    if (!deliveryFlags(settings).yotiEnabled) {
      return res.redirect("/checkout");
    }
    if (!yotiConfigured()) {
      req.flash("error", "The Yoti age check is not configured yet.");
      return res.redirect("/checkout");
    }
    const base = `${req.protocol}://${req.get("host")}`;
    const bahrainOrder = String(req.body.country || req.session?.checkoutCountry || "") === "Bahrain";
    const session = await createYotiSession({
      callbackUrl: `${base}/checkout/yoti/return`,
      cancelUrl: `${base}/checkout`,
      referenceId: String(req.session?.cartId || "checkout").slice(0, 40),
      issuingCountry: bahrainOrder ? "" : "GBR",
    });
    req.session.yotiPendingSessionId = session.id;
    req.session.yotiPendingName = {
      firstName: String(req.body.firstName || "").trim(),
      lastName: String(req.body.lastName || "").trim(),
    };
    return res.redirect(hostedUrl(session.id));
  } catch (error) {
    console.log("Yoti start error:", error.message);
    req.flash("error", "The Yoti age check could not be started. Please try again.");
    return res.redirect("/checkout");
  }
});

router.get("/yoti/return", async (req, res) => {
  try {
    const sessionId = String(req.query.sessionId || req.session?.yotiPendingSessionId || "");
    if (!sessionId) {
      req.flash("error", "The Yoti age check did not return a session.");
      return res.redirect("/checkout");
    }
    const result = await getYotiResult(sessionId);
    const record = resultRecord(result, req.session?.yotiPendingName || {});
    req.session.yotiAgeCheck = record;
    req.session.yotiGuestCheckout = !getUserId(req);
    const userId = getUserId(req);
    if (userId && record.status === "pass") {
      await User.findByIdAndUpdate(userId, { yotiAgeCheck: record });
    }
    if (record.status !== "pass") {
      req.flash("error", "The Yoti age check was not passed. Payment cannot continue.");
    } else {
      req.flash("success", "Yoti age check passed.");
    }
    return res.redirect("/checkout");
  } catch (error) {
    console.log("Yoti return error:", error.message);
    req.flash("error", "The Yoti age check result could not be confirmed. Please try again.");
    return res.redirect("/checkout");
  }
});

router.post("/place-order", async (req, res, next) => {
  const isWallet = req.body.paymentFlow === "wallet";
  let order;

  try {
    if (isWallet && !process.env.SUMUP_PUBLIC_KEY) {
      throw new CheckoutError("Express checkout is not configured. Please pay securely by card.", 503);
    }

    order = await prepareOrder(req);
    const sumupResult = await createHostedCheckout(order, req);
    const checkout = sumupResult.data;

    order.sumup = {
      checkoutId: checkout.id || "",
      checkoutReference: sumupResult.checkoutReference,
      checkoutUrl: checkout.hosted_checkout_url || "",
      status: checkout.status || "PENDING",
      paidAt: null,
      error: "",
      fulfilmentFinalised: false,
    };

    await order.save();

    if (isWallet) {
      return res.status(201).json({
        success: true,
        checkoutId: checkout.id,
        orderId: order._id.toString(),
        returnUrl: `/checkout/sumup/return/${order._id}`,
      });
    }

    return res.redirect(checkout.hosted_checkout_url);
  } catch (error) {
    if (order && !order.sumup?.checkoutId) {
      order.paymentStatus = "failed";
      order.sumup = {
        ...order.sumup,
        status: "failed",
        error: error.message,
        fulfilmentFinalised: false,
      };
      await order.save();
      await restorePointsForOrder(order);
    }

    console.log("SumUp checkout error:", error.message);

    if (isWallet) {
      return res.status(error.status || 502).json({
        success: false,
        message: error instanceof CheckoutError
          ? error.message
          : "Payment could not be started. Please try again.",
      });
    }

    if (error instanceof CheckoutError) {
      req.flash("error", error.message);
      return res.redirect(error.redirectTo);
    }

    req.flash("error", "Payment could not be started. Please try again.");
    return res.redirect("/checkout");
  }
});

router.get("/sumup/return/:orderId", async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.redirect("/shop");
    }

    if (!order.sumup?.checkoutId) {
      req.flash("error", "Payment checkout was not found for this order.");
      return res.redirect("/checkout");
    }

    const checkoutStatus = await getCheckoutStatus(order.sumup.checkoutId);
    const status = checkoutStatus.status || "";

    order.sumup = {
      ...order.sumup,
      status,
      error: status === "PAID" ? "" : `Payment status: ${status || "unknown"}`,
    };

    if (status === "PAID") {
      await order.save();
      await finalisePaidOrder(order);
      return res.redirect(`/checkout/success/${order._id}`);
    }

    order.paymentStatus = status === "FAILED" || status === "EXPIRED" ? "failed" : "pending";
    await order.save();

    return res.redirect(`/checkout/payment-pending/${order._id}`);
  } catch (error) {
    next(error);
  }
});

// Server-to-server backup for the browser redirect above — catches payments
// that complete after the customer closes the tab before being redirected
// back. SumUp's payload only carries a checkout id, so we never trust it
// directly: we always re-fetch the real status from SumUp before acting.
router.post("/sumup/webhook", async (req, res) => {
  try {
    const checkoutId = req.body?.id;

    if (!checkoutId) {
      return res.status(200).end();
    }

    const order = await Order.findOne({ "sumup.checkoutId": checkoutId });

    if (!order || order.sumup?.fulfilmentFinalised) {
      return res.status(200).end();
    }

    const checkoutStatus = await getCheckoutStatus(checkoutId);
    const status = checkoutStatus.status || "";

    if (status === "PAID") {
      await finalisePaidOrder(order);
    } else {
      order.paymentStatus = status === "FAILED" || status === "EXPIRED" ? "failed" : "pending";
      order.sumup = { ...order.sumup, status, error: `Payment status: ${status || "unknown"}` };
      await order.save();
    }

    return res.status(200).end();
  } catch (error) {
    console.log("SumUp webhook error:", error.message);
    return res.status(500).end();
  }
});

router.get("/payment-pending/:orderId", async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId).lean();

    if (!order) {
      return res.redirect("/shop");
    }

    if (order.paymentStatus === "paid" || order.sumup?.status === "PAID") {
      return res.redirect(`/checkout/success/${order._id}`);
    }

    res.render("checkout/success", {
      layout: "layouts/checkout-layout",
      title: order.paymentStatus === "failed" ? "Payment Not Completed" : "Payment Pending",
      order,
      paymentPending: true,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/restore-cart", async (req, res) => {
  try {
    const orderId = String(req.query.order || "").trim();
    const token = String(req.query.token || "").trim();
    if (!orderId || !token || mongoose.connection.readyState !== 1) {
      req.flash("error", "This basket link is not valid.");
      return res.redirect("/shop");
    }

    const order = await Order.findById(orderId).lean();
    const email = String(order?.customer?.email || "").trim().toLowerCase();
    if (!order || !email || !tokensMatch(restoreToken(order._id, email), token)) {
      req.flash("error", "This basket link is not valid.");
      return res.redirect("/shop");
    }

    if (order.paymentStatus === "paid") {
      req.flash("success", "This order is already paid.");
      return res.redirect("/shop");
    }

    const userId = getUserId(req);
    const sessionId = req.session?.cartId;
    let cart = await Cart.findOne(userId ? { user: userId } : { sessionId });
    if (!cart) {
      cart = new Cart({
        user: userId || null,
        sessionId,
        items: [],
        expiresAt: userId ? null : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
    }

    let restored = 0;
    for (const item of order.items || []) {
      if (!item?.product) continue;
      const product = await Product.findById(item.product);
      if (!product || product.stock <= 0 || isHiddenProduct(product)) continue;
      const quantity = Math.min(Math.max(Number(item.quantity) || 1, 1), product.stock);
      const price = product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price;
      const existing = cart.items.findIndex((entry) => String(entry.product) === String(product._id));
      if (existing > -1) {
        cart.items[existing].quantity = Math.min(product.stock, Math.max(cart.items[existing].quantity, quantity));
        cart.items[existing].priceAtTime = price;
      } else {
        cart.items.push({ product: product._id, quantity, priceAtTime: price });
      }
      restored += 1;
    }

    if (!restored) {
      req.flash("error", "Those items are no longer available. Please choose from the shop.");
      return res.redirect("/shop");
    }

    await cart.save();
    req.flash("success", "Your unpaid basket has been restored.");
    return res.redirect("/cart");
  } catch (error) {
    console.log("Restore cart failed:", error.message);
    req.flash("error", "We could not restore that basket just now.");
    return res.redirect("/shop");
  }
});

router.get("/reminder-opt-out", async (req, res) => {
  try {
    const orderId = String(req.query.order || "").trim();
    const token = String(req.query.token || "").trim();
    if (!orderId || !token || mongoose.connection.readyState !== 1) {
      return res.status(400).render("checkout/reminder-opt-out", {
        layout: "layouts/checkout-layout",
        title: "Reminder opt-out",
        ok: false,
        message: "This opt-out link is not valid.",
      });
    }

    const order = await Order.findById(orderId);
    const email = String(order?.customer?.email || "").trim().toLowerCase();
    if (!order || !email || !tokensMatch(reminderToken(order._id, email), token)) {
      return res.status(400).render("checkout/reminder-opt-out", {
        layout: "layouts/checkout-layout",
        title: "Reminder opt-out",
        ok: false,
        message: "This opt-out link is not valid.",
      });
    }

    await CheckoutReminderOptOut.findOneAndUpdate(
      { email },
      { email, orderId: String(order._id) },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    await Order.updateOne(
      { _id: order._id },
      { $set: { "emailNotifications.abandonedReminderOptOut": true } }
    );

    return res.render("checkout/reminder-opt-out", {
      layout: "layouts/checkout-layout",
      title: "Reminder opt-out",
      ok: true,
      message: "You will not receive unpaid-order reminders for this email address.",
    });
  } catch (error) {
    console.log("Reminder opt-out failed:", error.message);
    return res.status(500).render("checkout/reminder-opt-out", {
      layout: "layouts/checkout-layout",
      title: "Reminder opt-out",
      ok: false,
      message: "We could not save that opt-out just now. Please try again.",
    });
  }
});

router.get("/success/:orderId", async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId).lean();

    if (!order) {
      return res.redirect("/shop");
    }

    // The success URL is in the SumUp return path. Never show a paid
    // confirmation, or fire the purchase conversion, until SumUp says paid.
    if (order.paymentStatus !== "paid") {
      return res.redirect(`/checkout/payment-pending/${order._id}`);
    }

    res.render("checkout/success", {
      layout: "layouts/checkout-layout",
      title: "Order Confirmed",
      order,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
