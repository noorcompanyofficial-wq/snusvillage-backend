// Loyalty points for snusvillage.com — agreed with Hai on 3 Dec 2026:
// customers earn 5 points for every can bought, and 100 points = £1 off
// at checkout. Points live on the User (loyaltyPoints) and every movement
// is logged in LoyaltyTransaction.
const User = require("../models/User");
const LoyaltyTransaction = require("../models/LoyaltyTransaction");

const POINTS_PER_CAN = 5;
const POINTS_PER_POUND = 100;

function cansInOrder(order) {
  return (order?.items || []).reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0),
    0
  );
}

// Award points for a paid order. Called from finalisePaidOrder, which is
// already claimed atomically per order; the pointsAwarded flag is a second
// guard so points can never be awarded twice for the same order.
async function awardPointsForOrder(order) {
  try {
    if (!order?.user) return 0;
    if (order.loyalty?.pointsAwarded) return 0;

    const cans = cansInOrder(order);
    const points = cans * POINTS_PER_CAN;

    order.loyalty = {
      ...(order.loyalty || {}),
      pointsEarned: points,
      pointsAwarded: true,
    };
    await order.save();

    if (points <= 0) return 0;

    const updated = await User.findByIdAndUpdate(
      order.user,
      { $inc: { loyaltyPoints: points } },
      { new: true }
    ).select("loyaltyPoints");

    await LoyaltyTransaction.create({
      user: order.user,
      order: order._id,
      type: "earn",
      points,
      balanceAfter: updated ? updated.loyaltyPoints : null,
      note: `${cans} can${cans === 1 ? "" : "s"} x ${POINTS_PER_CAN} points`,
    });

    return points;
  } catch (error) {
    console.error("awardPointsForOrder failed:", error.message);
    return 0;
  }
}

// Deduct points at order creation. The balance guard ($gte) means points
// can never be spent twice, even across two checkouts at the same time.
async function redeemPoints(userId, points, orderId) {
  if (!userId || !points || points <= 0) return true;

  const updated = await User.findOneAndUpdate(
    { _id: userId, loyaltyPoints: { $gte: points } },
    { $inc: { loyaltyPoints: -points } },
    { new: true }
  ).select("loyaltyPoints");

  if (!updated) return false;

  await LoyaltyTransaction.create({
    user: userId,
    order: orderId || null,
    type: "redeem",
    points: -points,
    balanceAfter: updated.loyaltyPoints,
    note: "Spent at checkout",
  });

  return true;
}

// Give redeemed points back when an order fails, is cancelled or is
// refunded before it was paid. Idempotent via pointsReturned.
async function restorePointsForOrder(order) {
  try {
    if (!order?.user) return;
    const points = Number(order.loyalty?.pointsRedeemed || 0);
    if (points <= 0 || order.loyalty?.pointsReturned) return;
    if (order.paymentStatus === "paid") return;

    const updated = await User.findByIdAndUpdate(
      order.user,
      { $inc: { loyaltyPoints: points } },
      { new: true }
    ).select("loyaltyPoints");

    order.loyalty = { ...(order.loyalty || {}), pointsReturned: true };
    await order.save();

    await LoyaltyTransaction.create({
      user: order.user,
      order: order._id,
      type: "restore",
      points,
      balanceAfter: updated ? updated.loyaltyPoints : null,
      note: "Order did not complete — points returned",
    });
  } catch (error) {
    console.error("restorePointsForOrder failed:", error.message);
  }
}

module.exports = {
  POINTS_PER_CAN,
  POINTS_PER_POUND,
  cansInOrder,
  awardPointsForOrder,
  redeemPoints,
  restorePointsForOrder,
};
