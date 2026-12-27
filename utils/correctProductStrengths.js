const Product = require("../models/Products");

// Safe one-time corrections. Each update runs only while the stored
// nicotine value is still the known wrong figure, so a later admin edit
// is left alone.

const PINK_PUNCH_DESCRIPTION =
  "77 Pink Punch is a nicotine pouch from 77 with 10.4mg nicotine per pouch and a Pink Punch flavour. 20 pouches per can. For adults 18 and over.";

function caffeineDescription(name, mg) {
  return `${name} is a nicotine-free caffeine pouch from ICEBERG. Each pouch contains ${mg}mg caffeine. 20 pouches per can. For adults 18 and over.`;
}

const CAFFEINE_FIXES = [
  {
    slug: "iceberg-energy-watermelon-mint",
    sku: "ICEBERG-150MG-ENERGY-WATERMELON-MINT-CAFFEINE",
    wrongNicotine: "150",
    caffeine: "150",
    name: "ICEBERG Energy Watermelon Mint",
  },
  {
    slug: "iceberg-energy-strawberry-mango",
    sku: "ICEBERG-75MG-ENERGY-STRAWBERRY-MANGO-CAFFEINE",
    wrongNicotine: "75",
    caffeine: "75",
    name: "ICEBERG Energy Strawberry Mango",
  },
  {
    slug: "iceberg-energy-mango-caffeine",
    sku: "ICEBERG-75MG-ENERGY-MANGO-CAFFEINE",
    wrongNicotine: "75",
    caffeine: "75",
    name: "ICEBERG Energy Mango Caffeine",
  },
  {
    slug: "iceberg-energy-sour-berries",
    sku: "ICEBERG-75MG-ENERGY-SOUR-BERRIES-CAFFEINE",
    wrongNicotine: "75",
    caffeine: "75",
    name: "ICEBERG Energy Sour Berries",
  },
];

async function correctProductStrengths() {
  const results = [];

  const pinkPunch = await Product.findOne({
    $or: [{ slug: "77-pink-punch" }, { sku: "77-10MG-PINK-PUNCH" }],
  });

  if (pinkPunch && String(pinkPunch.nicotine).trim() === "100") {
    pinkPunch.nicotine = "10.4";
    pinkPunch.strength = "MEDIUM";
    if (/100\s*mg/i.test(String(pinkPunch.description || ""))) {
      pinkPunch.description = PINK_PUNCH_DESCRIPTION;
    }
    await pinkPunch.save();
    results.push({ slug: pinkPunch.slug, nicotine: pinkPunch.nicotine });
  }

  for (const fix of CAFFEINE_FIXES) {
    const product = await Product.findOne({
      $or: [{ slug: fix.slug }, { sku: fix.sku }],
    });
    if (!product || String(product.nicotine).trim() !== fix.wrongNicotine) continue;
    product.nicotine = "0";
    product.caffeine = fix.caffeine;
    product.strength = "LOW";
    product.description = caffeineDescription(fix.name, fix.caffeine);
    await product.save();
    results.push({ slug: product.slug, nicotine: product.nicotine, caffeine: product.caffeine });
  }

  return results;
}

module.exports = { correctProductStrengths };
