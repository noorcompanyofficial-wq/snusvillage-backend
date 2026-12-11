const express = require("express");
const Product = require("../models/Products");
const { mongoBrandKey, mongoBrandRank } = require("../utils/brandOrder");
const { prepareCards, EXCLUDE_SLUGS } = require("../utils/mgGroups");
const { notHiddenFilter } = require("../utils/hiddenProducts");
const { TIERS } = require("../utils/strength");
const { PAGE_SIZE, brandSlug, pageNumber, brandIntro, categoryLabel } = require("../utils/catalogSeo");

const router = express.Router();

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.get("/:slug", async (req, res) => {
  try {
    const rawSlug = String(req.params.slug || "").toLowerCase();
    if (rawSlug === "ki") return res.redirect(301, "/brand/ki-village");
    const slug = brandSlug(rawSlug);
    if (!slug || Product.db.readyState !== 1) {
      return res.status(404).render("404", {
        title: "Brand not found | Snus Village",
        robots: "noindex, follow",
      });
    }

    const names = await Product.distinct("brand", {
      isActive: { $ne: false },
      ...notHiddenFilter(),
    });
    const brand = names.find((name) => brandSlug(name) === slug);
    if (!brand) {
      return res.status(404).render("404", {
        title: "Brand not found | Snus Village",
        robots: "noindex, follow",
      });
    }

    const products = await Product.aggregate([
      {
        $match: {
          isActive: { $ne: false },
          category: { $not: /^vapes?$/i },
          slug: { $nin: EXCLUDE_SLUGS },
          brand: { $regex: `^${escapeRegex(brand)}$`, $options: "i" },
          ...notHiddenFilter(),
        },
      },
      { $addFields: { _brandKey: mongoBrandKey(), _brandRank: mongoBrandRank() } },
      { $sort: { _brandRank: 1, name: 1 } },
      { $project: { _brandKey: 0, _brandRank: 0 } },
    ]);

    const viewProducts = prepareCards(products);
    const pageCount = Math.max(1, Math.ceil(viewProducts.length / PAGE_SIZE));
    const safePage = Math.min(pageNumber(req.query.page), pageCount);
    const pageProducts = viewProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    const path = safePage > 1 ? `/brand/${slug}?page=${safePage}` : `/brand/${slug}`;
    const label = categoryLabel(brand);
    const intro = brandIntro(label, products);

    res.render("shop/brand", {
      title: `Buy ${label} Nicotine Pouches UK | Snus Village London`,
      description: intro,
      canonical: `https://www.snusvillage.com${path}`,
      robots: "index, follow",
      prevUrl: safePage > 1 ? `https://www.snusvillage.com/brand/${slug}${safePage === 2 ? "" : `?page=${safePage - 1}`}` : "",
      nextUrl: safePage < pageCount ? `https://www.snusvillage.com/brand/${slug}?page=${safePage + 1}` : "",
      brandName: label,
      intro,
      products: pageProducts,
      wishlistIds: (req.session?.user?.wishlist || []).map((id) => String(id)),
      pagination: {
        page: safePage,
        pageCount,
        total: viewProducts.length,
        prev: safePage > 1 ? `/brand/${slug}${safePage === 2 ? "" : `?page=${safePage - 1}`}` : "",
        next: safePage < pageCount ? `/brand/${slug}?page=${safePage + 1}` : "",
      },
      strengthTiers: TIERS,
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Error loading brand");
  }
});

module.exports = router;
