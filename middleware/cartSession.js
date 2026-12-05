const { v4: uuidv4 } = require("uuid");
const mongoose = require("mongoose");

// A guest who adds cans and then logs in used to lose the basket: cart
// lookups switch to { user } and never read the session cart. Claim it
// once, capping each line at live stock so checkout is not blocked later.
async function claimGuestCart(req) {
  const userId = req.session?.user?._id;
  const sessionId = req.session?.cartId;
  if (!userId || !sessionId) return;
  if (mongoose.connection.readyState !== 1) return;

  const Cart = require("../models/cart");
  const Product = require("../models/Products");

  const guestCart = await Cart.findOne({ sessionId, user: null });
  if (!guestCart?.items?.length) return;

  const userCart = await Cart.findOne({ user: userId, _id: { $ne: guestCart._id } });

  if (!userCart) {
    guestCart.user = userId;
    guestCart.expiresAt = null;
    await guestCart.save();
    return;
  }

  for (const item of guestCart.items) {
    const product = await Product.findById(item.product).select("stock");
    if (!product || product.stock <= 0) continue;
    const cap = product.stock;
    const idx = userCart.items.findIndex((entry) => String(entry.product) === String(item.product));
    if (idx > -1) {
      userCart.items[idx].quantity = Math.min(cap, userCart.items[idx].quantity + item.quantity);
    } else {
      userCart.items.push({
        product: item.product,
        quantity: Math.min(cap, item.quantity),
        priceAtTime: item.priceAtTime,
      });
    }
  }

  await userCart.save();
  await Cart.deleteOne({ _id: guestCart._id });
}

async function cartSession(req, res, next) {
  try {
    if (!req.session.cartId) {
      req.session.cartId = uuidv4();
    }
    if (req.session?.user?._id) {
      await claimGuestCart(req);
    }
  } catch (error) {
    console.log("Cart session error:", error.message);
  }
  next();
}

cartSession.claimGuestCart = claimGuestCart;
module.exports = cartSession;
