// One-off loyalty test helper. Modes (argv[2]):
//   seed      — set the test user's balance to 250 points with a seed
//               ledger entry (clears the test user's old ledger rows)
//   awardtest — create a dummy PAID order (3 cans) for the test user and
//               call awardPointsForOrder twice (idempotency check)
//   report    — dump the test user's balance, ledger and recent orders
// Results emailed to snusvillage@gmail.com. Test user only.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };
const EMAIL = "loyalty-test@snusvillage.com";
const MODE = process.argv[2] || "report";

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const User = require("./models/User");
  const LoyaltyTransaction = require("./models/LoyaltyTransaction");
  const Order = require("./models/order");
  const { awardPointsForOrder } = require("./utils/loyalty");

  const user = await User.findOne({ email: EMAIL });
  if (!user) { log("NO TEST USER — register it on the site first:", EMAIL); }
  else {
    log("test user:", String(user._id), "| balance:", user.loyaltyPoints, "| verified:", user.isVerified);

    if (MODE === "verify") {
      user.isVerified = true;
      user.verifyCode = undefined;
      user.verifyCodeExpire = undefined;
      await user.save();
      log("test user marked verified");
    }

    if (MODE === "seed") {
      await LoyaltyTransaction.deleteMany({ user: user._id });
      user.loyaltyPoints = 250;
      await user.save();
      await LoyaltyTransaction.create({
        user: user._id, type: "earn", points: 250, balanceAfter: 250,
        note: "Test seed",
      });
      log("seeded: balance 250, ledger reset");
    }

    if (MODE === "awardtest") {
      const order = await Order.create({
        user: user._id,
        customer: { email: EMAIL, firstName: "Loyalty", lastName: "Test", phone: "07700900000" },
        items: [{ name: "TEST CAN", brand: "TEST", quantity: 3, price: 5 }],
        subtotal: 15, total: 15,
        paymentStatus: "paid", orderStatus: "processing",
      });
      const r1 = await awardPointsForOrder(order);
      const r2 = await awardPointsForOrder(order);
      const fresh = await User.findById(user._id).lean();
      log("award call 1:", JSON.stringify(r1));
      log("award call 2 (must be awarded:false):", JSON.stringify(r2));
      log("balance after award test:", fresh.loyaltyPoints, "(expect 265)");
      await Order.deleteOne({ _id: order._id });
      log("dummy order deleted");
    }

    if (MODE === "report") {
      const txns = await LoyaltyTransaction.find({ user: user._id }).sort({ createdAt: -1 }).limit(10).lean();
      log("ledger (newest first):");
      txns.forEach((t) => log(" ", t.type, t.points, "bal:", t.balanceAfter, "|", t.note || "", "| order:", t.order ? String(t.order) : "-"));
      const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(5).lean();
      log("recent orders:");
      orders.forEach((o) => log(" ", String(o._id), o.paymentStatus, o.orderStatus, "total:", o.total, "| loyalty:", JSON.stringify(o.loyalty || null)));
    }
  }

  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: `Loyalty test ${MODE} result (website)`,
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
