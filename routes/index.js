const express = require("express");
const router = express.Router();
const HomepageContent = require("../models/HomepageContent");
const Product = require("../models/Products");

router.get("/", async (req, res) => {
  let homepageContent = null;
  let bestSellerProducts = [];
  let featuredProducts = [];
  let nordicProducts = [];
  let cubaProducts = [];
  let brandCategories = [];
  let mixProducts = [];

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
        .sort({ name: 1 })
        .limit(40)
        .lean();

      cubaProducts = await Product.find({
        isActive: { $ne: false },
        brand: { $regex: "^cuba", $options: "i" },
      })
        .sort({ nicotine: 1, name: 1 })
        .limit(60)
        .lean();

      mixProducts = await Product.find({
        isActive: { $ne: false },
        brand: { $not: /^nordic/i },
        nicotine: { $gt: 0 },
      })
        .sort({ nicotine: 1, brand: 1, name: 1 })
        .limit(220)
        .lean();

      const brandAgg = await Product.aggregate([
        { $match: { isActive: { $ne: false }, brand: { $nin: [null, ""] } } },
        { $group: { _id: "$brand", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);
      const imgAgg = await Product.aggregate([
        {
          $match: {
            isActive: { $ne: false },
            brand: { $nin: [null, ""] },
            "images.0": { $exists: true },
          },
        },
        { $sort: { isBestSeller: -1, updatedAt: -1 } },
        {
          $group: {
            _id: "$brand",
            img: { $first: { $arrayElemAt: ["$images", 0] } },
          },
        },
      ]);
      const imgByBrand = {};
      imgAgg.forEach((r) => {
        imgByBrand[String(r._id || "").trim().toUpperCase()] = r.img;
      });
      brandCategories = brandAgg
        .map((b) => {
          const name = String(b._id || "").trim();
          return { name, count: b.count, img: imgByBrand[name.toUpperCase()] || "" };
        })
        .filter((b) => b.name);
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
    cubaProducts,
    brandCategories,
    mixProducts,
  });
});

module.exports = router;
