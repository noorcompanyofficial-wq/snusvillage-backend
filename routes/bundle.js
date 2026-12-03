const express = require("express");
const router = express.Router();
const Product = require("../models/Products");

// Bundle builder pages — pick exactly N standard (£5) cans for the bundle
// price. The cart's mix-and-match pricing (utils/mixAndMatch) charges the
// same totals, so the builder simply fills the cart.
const BUNDLES = {
  2: { price: 9 },
  3: { price: 12 },
  5: { price: 20 },
  10: { price: 38 },
  50: { price: 180 },
  100: { price: 350 },
};

router.get("/:size", async (req, res) => {
  const size = parseInt(req.params.size, 10);
  const cfg = BUNDLES[size];
  if (!cfg) return res.redirect("/shop?mix=1");

  let groups = [];
  try {
    const products = await Product.find({
      isActive: { $ne: false },
      price: 5,
      nicotine: { $gt: 0 },
    })
      .sort({ nicotine: 1, brand: 1, name: 1 })
      .limit(250)
      .lean();
    const byMg = {};
    products.forEach((p) => {
      const key = String(Number(p.nicotine));
      if (!byMg[key]) byMg[key] = [];
      byMg[key].push(p);
    });
    groups = Object.keys(byMg)
      .sort((a, b) => Number(a) - Number(b))
      .map((mg) => ({ mg, products: byMg[mg] }));
  } catch (err) {
    console.log("Bundle page load failed:", err.message);
  }

  res.render("shop/bundle", {
    title: `Pick any ${size} cans for £${cfg.price} | Snus Village`,
    description: `Build your bundle: pick any ${size} cans from any brand for £${cfg.price} at Snus Village — every can £5, bundle prices applied automatically.`,
    size,
    price: cfg.price,
    groups,
  });
});

module.exports = router;
