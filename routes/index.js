const express = require("express");
const router = express.Router();
const HomepageContent = require("../models/HomepageContent");
const Product = require("../models/Products");
const { prepareCards, EXCLUDE_SLUGS } = require("../utils/mgGroups");
const { isHiddenProduct, notHiddenFilter } = require("../utils/hiddenProducts");

router.get("/", async (req, res) => {
  let homepageContent = null;
  let bestSellerProducts = [];
  let featuredProducts = [];
  let nordicProducts = [];
  let cubaProducts = [];
  let nordicTotal = 0;
  let cubaTotal = 0;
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
        ...notHiddenFilter(),
      })
        .sort({ updatedAt: -1 })
        .limit(4)
        .lean();

      featuredProducts = await Product.find({
        isActive: { $ne: false },
        isFeatured: true,
        ...notHiddenFilter(),
      })
        .sort({ updatedAt: -1 })
        .limit(4)
        .lean();

      const nordicFilter = { isActive: { $ne: false }, brand: { $regex: "^nordic", $options: "i" }, slug: { $nin: EXCLUDE_SLUGS }, ...notHiddenFilter() };
      const cubaFilter = { isActive: { $ne: false }, brand: { $regex: "^cuba", $options: "i" }, slug: { $nin: EXCLUDE_SLUGS }, ...notHiddenFilter() };
      const cardFields = "name slug images nicotine brand flavour strength stock price discountPrice showSaleBadge isBestSeller isFeatured format flavourTags createdAt";
      const [nordicAll, nordicSkuCount, cubaAll, cubaSkuCount] = await Promise.all([
        Product.find(nordicFilter).sort({ name: 1 }).select(cardFields).lean(),
        Product.countDocuments(nordicFilter),
        Product.find(cubaFilter).sort({ nicotine: 1, name: 1 }).select(cardFields).lean(),
        Product.countDocuments(cubaFilter),
      ]);
      nordicProducts = prepareCards(nordicAll).slice(0, 8);
      cubaProducts = prepareCards(cubaAll).slice(0, 8);
      nordicTotal = nordicSkuCount;
      cubaTotal = cubaSkuCount;

      mixProducts = prepareCards(await Product.find({
        isActive: { $ne: false },
        brand: { $not: /^nordic/i },
        nicotine: { $gt: 0 },
        slug: { $nin: EXCLUDE_SLUGS },
        ...notHiddenFilter(),
      })
        .sort({ nicotine: 1, brand: 1, name: 1 })
        .limit(220)
        .lean());

      const brandAgg = await Product.aggregate([
        { $match: { isActive: { $ne: false }, brand: { $nin: [null, ""] }, ...notHiddenFilter() } },
        { $group: { _id: "$brand", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);
      const imgAgg = await Product.aggregate([
        {
          $match: {
            isActive: { $ne: false },
            brand: { $nin: [null, ""] },
            "images.0": { $exists: true },
            ...notHiddenFilter(),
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
      if (homepageContent?.hero?.slides) {
        homepageContent.hero.slides = homepageContent.hero.slides.filter(
          (slide) => !isHiddenProduct(slide.product)
        );
      }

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
    description: "Shop premium nicotine pouches from Snus Village London — every can £5, bundle prices up to 100 cans, hand delivery within 2 miles of Edgware Road and free Pay & Collect from Edgware Road.",
    canonical: "https://www.snusvillage.com",
    homepageContent,
    bestSellerProducts,
    featuredProducts,
    nordicProducts,
    nordicTotal,
    cubaProducts,
    cubaTotal,
    brandCategories,
    mixProducts,
  });
});

module.exports = router;
