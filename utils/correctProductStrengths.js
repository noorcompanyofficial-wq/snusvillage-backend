const Product = require("../models/Products");

// Safe one-time corrections. Each update runs only while the stored
// nicotine value is still the known wrong figure, so a later admin edit
// is left alone.

const PINK_PUNCH_DESCRIPTION =
  "77 Pink Punch is a nicotine pouch from 77 with 10.4mg nicotine per pouch and a Pink Punch flavour. 20 pouches per can. For adults 18 and over.";

const WATERMELON_MINT_DESCRIPTION =
  "ICEBERG Energy Watermelon Mint is a nicotine-free caffeine pouch from ICEBERG. Each pouch contains 150mg caffeine. 20 pouches per can. For adults 18 and over.";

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

  const watermelon = await Product.findOne({
    $or: [
      { slug: "iceberg-energy-watermelon-mint" },
      { sku: "ICEBERG-150MG-ENERGY-WATERMELON-MINT-CAFFEINE" },
    ],
  });

  if (watermelon && String(watermelon.nicotine).trim() === "150") {
    watermelon.nicotine = "0";
    watermelon.caffeine = "150";
    watermelon.strength = "LOW";
    watermelon.description = WATERMELON_MINT_DESCRIPTION;
    await watermelon.save();
    results.push({ slug: watermelon.slug, nicotine: watermelon.nicotine, caffeine: watermelon.caffeine });
  }

  return results;
}

module.exports = { correctProductStrengths };
