const express = require("express");
const router = express.Router();
const Product = require("../models/Products");
const SearchAnalytics = require("../models/SearchAnalytics");
const { sortBrands, mongoBrandKey, mongoBrandRank } = require("../utils/brandOrder");
const { prepareCards, EXCLUDE_SLUGS } = require("../utils/mgGroups");
const { notHiddenFilter } = require("../utils/hiddenProducts");
const { TIERS } = require("../utils/strength");
const { PAGE_SIZE, pageNumber, isFacetedQuery } = require("../utils/catalogSeo");

function shopPagePath(page, query, faceted) {
  const params = new URLSearchParams();
  if (faceted) {
    Object.entries(query || {}).forEach(([key, value]) => {
      if (key === "page" || value === undefined || value === null || String(value).trim() === "") return;
      params.set(key, String(value));
    });
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const flavourKeywordGroups = {
  berry: ["berry", "berries", "blueberry", "raspberry", "strawberry", "blackberry", "blackcurrant"],
  berries: ["berry", "berries", "blueberry", "raspberry", "strawberry", "blackberry", "blackcurrant"],
  fruit: [
    "apple", "banana", "berry", "berries", "blackcurrant", "blueberry", "cherry", "grape",
    "kiwi", "lemon", "lime", "mango", "melon", "orange", "peach", "pineapple", "raspberry",
    "strawberry", "watermelon",
  ],
  tropical: ["banana", "kiwi", "mango", "melon", "peach", "pineapple", "watermelon"],
  mint: ["mint", "menthol", "peppermint", "cool", "ice", "icy", "frost"],
  "ice mint": ["ice", "icy", "mint", "menthol", "cool", "frost"],
};

function getFlavourKeywords(value) {
  const normalised = String(value || "").trim().toLowerCase();
  if (!normalised) return [];

  return Array.from(
    new Set([normalised, normalised.replace(/s$/, ""), ...(flavourKeywordGroups[normalised] || [])].filter(Boolean))
  );
}

function buildFlavourFilter(value) {
  const keywords = getFlavourKeywords(value);
  if (!keywords.length) return null;

  return {
    $or: keywords.flatMap((keyword) => {
      const regex = { $regex: escapeRegex(keyword), $options: "i" };
      return [{ flavour: regex }, { name: regex }];
    }),
  };
}

// Curated flavour categories shown as sidebar pills. Each product is tagged
// with every category whose keywords match its flavour/name text, so a
// product can appear under more than one pill (e.g. "Cherry Cola").
const FLAVOUR_PILLS = [
  { key: "mint", label: "Mint", keywords: ["mint", "menthol", "peppermint"] },
  { key: "berry", label: "Berry", keywords: ["berry", "berries", "blueberry", "raspberry", "strawberry", "blackcurrant"] },
  { key: "citrus", label: "Citrus", keywords: ["citrus", "lemon", "lime", "orange"] },
  { key: "apple", label: "Apple", keywords: ["apple"] },
  { key: "grape", label: "Grape", keywords: ["grape"] },
  { key: "watermelon", label: "Watermelon", keywords: ["watermelon"] },
  { key: "cola", label: "Cola", keywords: ["cola"] },
  { key: "tropical", label: "Tropical", keywords: ["mango", "pineapple", "peach", "banana", "kiwi"] },
];

function getFlavourTags(product) {
  const haystack = `${product.flavour || ""} ${product.name || ""}`.toLowerCase();
  return FLAVOUR_PILLS.filter((pill) => pill.keywords.some((kw) => haystack.includes(kw))).map((pill) => pill.key);
}

const STRENGTHS = TIERS.map((tier) => tier.id);
const FORMATS = ["All White", "Original", "Slim", "Mini"];

router.get("/", async (req, res) => {
  try {
    const { brand, strength, flavour, search, category } = req.query;

    if (Product.db.readyState !== 1) {
      return res.render("shop/shop", {
        title: "Buy Snus UK – Nicotine Pouches Shop | Snus Village London",
        description:
          "Buy genuine tobacco-free snus and nicotine pouches in the UK: White Fox, Siberia, VELO, Iceberg & more. Order online for Pay & Collect at Edgware Road or visit our 5 London shops. 18+ only.",
        canonical: "https://www.snusvillage.com/shop",
        products: [],
        totalProducts: 0,
        catalogueTotals: { products: 0, brands: 0, strengths: STRENGTHS.length },
        facets: { brands: [], strengths: [], flavours: [], formats: [] },
        priceRange: { min: 0, max: 20 },
        wishlistIds: [],
        flavourPills: FLAVOUR_PILLS,
        query: req.query,
        pagination: { page: 1, pageCount: 1, total: 0, prev: "", next: "" },
        robots: "index, follow",
      });
    }

    const filter = {
      isActive: { $ne: false },
      slug: { $nin: EXCLUDE_SLUGS },
      ...notHiddenFilter(),
    };
    // Vapes stay off the pouch grid. A search can still find them.
    if (!String(search || "").trim()) {
      filter.category = { $not: /^vapes?$/i };
    }

    const advancedFilters = [];

    if (brand) filter.brand = { $regex: `^${escapeRegex(brand)}$`, $options: "i" };
    // Strength stays a client filter so a grouped card can still offer every mg.
    if (category) filter.category = { $regex: escapeRegex(category), $options: "i" };
    if (flavour) advancedFilters.push(buildFlavourFilter(flavour));

    if (search) {
      advancedFilters.push({
        $or: [
          { name: { $regex: escapeRegex(search), $options: "i" } },
          { brand: { $regex: escapeRegex(search), $options: "i" } },
          { flavour: { $regex: escapeRegex(search), $options: "i" } },
          { description: { $regex: escapeRegex(search), $options: "i" } },
        ],
      });
    }

    if (advancedFilters.length) filter.$and = advancedFilters;

    const [products, catalogueProductCount, catalogueBrands] = await Promise.all([
      Product.aggregate([
        { $match: filter },
        { $addFields: { _brandKey: mongoBrandKey(), _brandRank: mongoBrandRank() } },
        { $sort: { _brandRank: 1, _brandKey: 1, createdAt: -1, name: 1 } },
        { $project: { _brandKey: 0, _brandRank: 0 } },
      ]),
      Product.countDocuments({ isActive: { $ne: false }, category: { $not: /^vapes?$/i }, ...notHiddenFilter() }),
      Product.distinct("brand", { isActive: { $ne: false }, category: { $not: /^vapes?$/i }, ...notHiddenFilter() }),
    ]);

    // Facet counts are computed from the current (already query-param-filtered)
    // result set, so the sidebar reflects what's actually on the page and lets
    // the customer refine further client-side without another round trip.
    const brandCounts = new Map();
    const strengthCounts = new Map();
    const flavourCounts = new Map();
    const formatCounts = new Map();
    let priceMin = Infinity;
    let priceMax = 0;

    products.forEach((p) => {
      const brandName = String(p.brand || "").trim();
      if (brandName) brandCounts.set(brandName, (brandCounts.get(brandName) || 0) + 1);

      const caffeineProduct = Boolean(String(p.caffeine || "").trim()) || /caffeine/i.test(`${p.sku || ""} ${p.slug || ""} ${p.name || ""}`);
      if (p.strength && p.kind !== "device" && p.kind !== "vape" && !caffeineProduct) strengthCounts.set(p.strength, (strengthCounts.get(p.strength) || 0) + 1);

      if (p.format) formatCounts.set(p.format, (formatCounts.get(p.format) || 0) + 1);

      p.flavourTags = getFlavourTags(p);
      p.flavourTags.forEach((tag) => flavourCounts.set(tag, (flavourCounts.get(tag) || 0) + 1));

      const finalPrice = p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.price;
      if (Number.isFinite(finalPrice)) {
        priceMin = Math.min(priceMin, finalPrice);
        priceMax = Math.max(priceMax, finalPrice);
      }
    });

    const viewProducts = prepareCards(products);
    const cardBrandCounts = new Map();
    const cardStrengthCounts = new Map();
    viewProducts.forEach((card) => {
      const brandName = String(card.brand || "").trim();
      if (brandName) cardBrandCounts.set(brandName, (cardBrandCounts.get(brandName) || 0) + 1);
      const seen = new Set();
      (card.mgVariants || []).forEach((variant) => {
        const id = variant.strengthKey;
        if (id && !seen.has(id)) {
          seen.add(id);
          cardStrengthCounts.set(id, (cardStrengthCounts.get(id) || 0) + 1);
        }
      });
    });

    const facets = {
      brands: sortBrands(Array.from(cardBrandCounts.entries()).map(([name, count]) => ({ name, count })), (b) => b.name),
      strengths: TIERS.filter((tier) => cardStrengthCounts.has(tier.id)).map((tier) => ({
        id: tier.id,
        name: tier.id,
        label: tier.label,
        range: tier.range,
        color: tier.color,
        bar: tier.bar,
        count: cardStrengthCounts.get(tier.id),
      })),
      flavours: FLAVOUR_PILLS.filter((pill) => flavourCounts.has(pill.key)).map((pill) => ({ ...pill, count: flavourCounts.get(pill.key) })),
      formats: FORMATS.filter((f) => formatCounts.has(f)).map((name) => ({ name, count: formatCounts.get(name) })),
    };

    if (priceMin === Infinity) priceMin = 0;

    let wishlistIds = [];
    if (req.session?.user?.wishlist) {
      wishlistIds = req.session.user.wishlist.map((id) => String(id));
    }

    if (search && String(search).trim().length >= 2) {
      SearchAnalytics.create({
        term: String(search).trim().toLowerCase(),
        originalTerm: String(search).trim(),
        resultCount: viewProducts.length,
        hadResults: viewProducts.length > 0,
        filters: { brand: brand || "", strength: strength || "", flavour: flavour || "" },
        sessionId: req.sessionID || "",
        user: req.session?.user?._id || null,
        ip: req.ip || req.headers["x-forwarded-for"] || "",
      }).catch((analyticsErr) => {
        console.log("Search analytics save failed:", analyticsErr.message);
      });
    }

    if (req.headers.accept && req.headers.accept.includes("application/json")) {
      return res.json({ products: viewProducts, totalProducts: viewProducts.length, facets });
    }

    const faceted = isFacetedQuery(req.query);
    const pageCount = Math.max(1, Math.ceil(viewProducts.length / PAGE_SIZE));
    const safePage = Math.min(pageNumber(req.query.page), pageCount);
    const pageProducts = viewProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    const canonicalPath = faceted ? "/shop" : shopPagePath(safePage, req.query, false);

    res.render("shop/shop", {
      title: "Buy Snus UK – Nicotine Pouches Shop | Snus Village London",
      description:
        "Buy genuine tobacco-free snus and nicotine pouches in the UK: White Fox, Siberia, VELO, Iceberg & more. Order online for Pay & Collect at Edgware Road or visit our 5 London shops. 18+ only.",
      canonical: "https://www.snusvillage.com" + canonicalPath,
      robots: faceted ? "noindex, follow" : "index, follow",
      prevUrl: safePage > 1 ? "https://www.snusvillage.com" + shopPagePath(safePage - 1, req.query, faceted) : "",
      nextUrl: safePage < pageCount ? "https://www.snusvillage.com" + shopPagePath(safePage + 1, req.query, faceted) : "",
      pagination: {
        page: safePage,
        pageCount,
        total: viewProducts.length,
        prev: safePage > 1 ? shopPagePath(safePage - 1, req.query, faceted) : "",
        next: safePage < pageCount ? shopPagePath(safePage + 1, req.query, faceted) : "",
      },
      products: pageProducts,
      totalProducts: viewProducts.length,
      catalogueTotals: {
        products: catalogueProductCount,
        brands: catalogueBrands.filter(Boolean).length,
        strengths: STRENGTHS.length,
      },
      facets,
      priceRange: { min: Math.floor(priceMin), max: Math.ceil(priceMax) },
      wishlistIds,
      flavourPills: FLAVOUR_PILLS,
      query: req.query,
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Error loading shop");
  }
});

module.exports = router;
