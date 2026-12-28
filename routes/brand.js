const express = require("express");
const Product = require("../models/Products");
const { mongoBrandKey, mongoBrandRank } = require("../utils/brandOrder");
const { prepareCards, EXCLUDE_SLUGS } = require("../utils/mgGroups");
const { notHiddenFilter } = require("../utils/hiddenProducts");
const { TIERS } = require("../utils/strength");
const { PAGE_SIZE, brandSlug, pageNumber, brandIntro, brandMetaDescription, brandLabel, cleanText, isWhiteFoxBrand, whiteFoxFacts } = require("../utils/catalogSeo");
const { brandGuide } = require("../utils/brandGuide");

const router = express.Router();

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.get("/:slug", async (req, res) => {
  try {
    const slug = brandSlug(req.params.slug);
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
          ...(brandSlug(brand) === "ignite" ? {} : { category: { $not: /^vapes?$/i } }),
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
    const intro = brandIntro(cleanText(brand), products);
    const description = brandMetaDescription(brand, products);
    const allVapes = products.length > 0 && products.every((product) => product.kind === "vape");
    const kitsAndPods = allVapes && products.every((product) => /\b(kit|pods?)\b/i.test(product.name || ""));

    res.render("shop/brand", {
      title: isWhiteFoxBrand(brand)
        ? "White Fox Snus and Nicotine Pouches UK | Snus Village London"
        : kitsAndPods
        ? `Buy ${brandLabel(brand)} Kits and Pods UK | Snus Village London`
        : allVapes
          ? `Buy ${brandLabel(brand)} Vapes UK | Snus Village London`
          : `Buy ${brandLabel(brand)} Nicotine Pouches UK | Snus Village London`,
      description,
      brandVideo: brandSlug(brand) === "ignite"
        ? {
            src: "/videos/ignite-where-bold-begins.mp4",
            poster: "/videos/ignite-where-bold-begins-poster.jpg",
            title: "Ignite — Where bold begins",
          }
        : null,
      canonical: `https://www.snusvillage.com${path}`,
      robots: "index, follow",
      prevUrl: safePage > 1 ? `https://www.snusvillage.com/brand/${slug}${safePage === 2 ? "" : `?page=${safePage - 1}`}` : "",
      nextUrl: safePage < pageCount ? `https://www.snusvillage.com/brand/${slug}?page=${safePage + 1}` : "",
      brandName: cleanText(brand),
      intro,
      brandGuide: brandGuide(brand, products),
      whiteFoxFacts: isWhiteFoxBrand(brand) ? whiteFoxFacts(products) : null,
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
