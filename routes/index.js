const express = require("express");
const router = express.Router();
const HomepageContent = require("../models/HomepageContent");
const Product = require("../models/Products");

router.get("/", async (req, res) => {
  let homepageContent = null;
  let bestSellerProducts = [];
  let featuredProducts = [];
  let nordicProducts = [];

  try {
    if (HomepageContent.db.readyState === 1) {
      homepageContent = await HomepageContent.findOne({ key: "homepage" })
        .populate("hero.slides.product")
        .lean();

      bestSellerProducts = await Product.find({
        isActive: { $ne: false },
        isBestSeller: true,
      })
        .sort({ updatedAt: -1 })
        .limit(4)
        .lean();

      featuredProducts = await Product.find({
        isActive: { $ne: false },
        isFeatured: true,
      })
        .sort({ updatedAt: -1 })
        .limit(4)
        .lean();

      nordicProducts = await Product.find({
        isActive: { $ne: false },
        brand: { $regex: "^nordic", $options: "i" },
      })
        .sort({ isBestSeller: -1, updatedAt: -1 })
        .limit(4)
        .lean();
    }
  } catch (err) {
    console.log("Homepage content/products load failed:", err.message);
  }

  res.render("index/index", {
    layout: false,
    title: "Snus Village | Premium Nicotine Pouches UK",
    description: "Shop premium nicotine pouches from Snus Village London — every can £5, bundle prices up to 100 cans, hand delivery within 2 miles of Edgware Road and free Click & Collect.",
    canonical: "https://www.snusvillage.com",
    homepageContent,
    bestSellerProducts,
    featuredProducts,
    nordicProducts,
  });
});

module.exports = router;
