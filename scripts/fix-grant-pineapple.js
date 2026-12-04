require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/Products");

// Corrects the stored name "Grant Pineapple Extreme" to "Garant Pineapple Extreme".
// The slug stays put so existing links keep working. Cards already show Garant
// even before this runs. Run: node scripts/fix-grant-pineapple.js

async function fixGrant() {
  if (!process.env.MONGO_URI) {
    console.log("MONGO_URI is missing. Nothing was changed.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  const products = await Product.find({
    $or: [
      { name: /\bgrant\b/i },
      { brand: /^\s*grant\s*$/i },
      { slug: "grant-pineapple-extreme" },
    ],
  });

  if (!products.length) {
    console.log("No Grant products found.");
    await mongoose.disconnect();
    return;
  }

  for (const product of products) {
    const before = { name: product.name, brand: product.brand };
    if (/\bgrant\b/i.test(product.name || "")) {
      product.name = String(product.name).replace(/\bgrant\b/gi, "Garant");
    }
    if (/^\s*grant\s*$/i.test(product.brand || "")) {
      product.brand = "GARANT";
    }
    if (before.name === product.name && before.brand === product.brand) {
      console.log("Unchanged", product.slug || product._id);
      continue;
    }
    await product.save();
    console.log("Updated", product.slug || product._id, "->", product.brand, product.name);
  }

  await mongoose.disconnect();
}

fixGrant().catch((err) => {
  console.error(err);
  process.exit(1);
});
