const express = require("express");
const router = express.Router();
const Product = require("../models/Products");
const { notHiddenFilter } = require("../utils/hiddenProducts");

// Nicotine is stored as a string. Numeric values ("12", "8 mg") group by mg.
// Anything else ("See packaging") keeps its own label so the filter never
// prints "NaN mg". Blank and non-positive values are left out of the builder.
function bundleStrengthGroup(value) {
  const raw = String(value ?? "").trim();
  const match = raw.match(/^(\d+(?:\.\d+)?)(?:\s*mg(?:\/pouch)?)?$/i);

  if (match) {
    const mg = Number(match[1]);
    if (!Number.isFinite(mg) || mg <= 0) return null;
    return {
      key: `mg:${mg}`,
      mg: String(mg),
      numeric: true,
      sort: mg,
    };
  }

  if (!raw) return null;

  return {
    key: `text:${raw.toLowerCase()}`,
    mg: raw,
    numeric: false,
    sort: Number.POSITIVE_INFINITY,
  };
}

function groupBundleProducts(products) {
  const byKey = new Map();

  (products || []).forEach((product) => {
    const group = bundleStrengthGroup(product && product.nicotine);
    if (!group) return;
    if (!byKey.has(group.key)) byKey.set(group.key, { ...group, products: [] });
    byKey.get(group.key).products.push(product);
  });

  return Array.from(byKey.values()).sort((a, b) => {
    if (a.numeric !== b.numeric) return a.numeric ? -1 : 1;
    if (a.numeric && a.sort !== b.sort) return a.sort - b.sort;
    return String(a.mg).localeCompare(String(b.mg));
  });
}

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
    if (Product.db.readyState === 1) {
      const products = await Product.find({
        isActive: { $ne: false },
        price: 5,
        ...notHiddenFilter(),
      })
        .sort({ brand: 1, name: 1 })
        .limit(250)
        .lean();
      groups = groupBundleProducts(products);
    }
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
module.exports.groupBundleProducts = groupBundleProducts;
module.exports.bundleStrengthGroup = bundleStrengthGroup;
