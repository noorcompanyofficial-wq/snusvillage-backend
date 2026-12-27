// Products that share a brand and flavour, and differ only by strength,
// collapse into one card. Exceptions and hidden duplicates live here.

const EXCLUDE_SLUGS = [
  // Second 20mg Iceberg Watermelon Mint Gum listing. The plain slug keeps
  // the can photo; this one stays in the database but is left off the shop.
  "iceberg-watermelon-mint-gum-medium",
];

const NEVER_GROUP_SLUGS = [
  "siberia",
  "siberia-black-slim",
  "siberia-brown-tight",
  "siberia-red-tight",
  "siberia-mini-portion",
  "grant-pineapple-extreme",
];

// Extra tokens that must keep otherwise similar cans apart.
// Longer Siberia phrases come before the bare "slim" word so Super Slim,
// Ultra Slim and Slim Portion do not share one card.
const SPLIT_RULES = [
  { brand: "CUBA", tokens: ["ninja", "black", "white"] },
  { brand: "KILLA", tokens: ["cry", "dry"] },
  { brand: "NORDIC SPIRIT", tokens: ["mini"] },
  { brand: "SIBERIA", tokens: ["black", "brown", "red", "tight", "mini", "super slim", "ultra slim", "slim portion", "slim"] },
];

const NORDIC_PACKSHOT_SLUGS = [
  "nordic-spirit-chilli-melon-3-dot",
  "nordic-spirit-frosty-berry-3-dot",
  "nordic-spirit-frosty-berry-6-dot",
  "nordic-spirit-frosty-mint-4-dot",
  "nordic-spirit-frosty-mint-6-dot",
  "nordic-spirit-icy-peppermint-4-dot",
  "nordic-spirit-icy-peppermint-6-dot",
  "nordic-spirit-icy-strawberry-2-dot",
  "nordic-spirit-icy-strawberry-3-dot",
  "nordic-spirit-icy-watermelon-2-dot",
  "nordic-spirit-icy-watermelon-3-dot",
  "nordic-spirit-jalapeno-lime-3-dot",
  "nordic-spirit-mint-4-dot",
  "nordic-spirit-raspberry-3-dot",
  "nordic-spirit-raspberry-mini-1-dot",
  "nordic-spirit-spearmint-2-dot",
  "nordic-spirit-spearmint-3-dot",
  "nordic-spirit-spearmint-4-dot",
  "nordic-spirit-spearmint-mini-2-dot",
  "nordic-spirit-sweet-mint-2-dot",
  "nordic-spirit-sweet-mint-3-dot",
  "nordic-spirit-sweet-mint-4-dot",
  "nordic-spirit-sweet-mint-mini-1-dot",
  "nordic-spirit-tropical-mix-2-dot",
  "nordic-spirit-tropical-mix-3-dot",
  "nordic-spirit-watermelon-2-dot",
  "nordic-spirit-watermelon-3-dot",
];

const { tierOf } = require("./strength");
const { isHiddenProduct } = require("./hiddenProducts");
const { isCaffeineProduct, caffeineAmount } = require("./caffeineProduct");

// Suave prints strength as a word plus dots on the lid. The shop filter
// still uses the site-wide mg tiers (strengthKey); only the label, bar
// and colour on a Suave card follow this scale.
const SUAVE_MARKS = {
  // Bright enough to read on the navy shop cards and on the white product page.
  9: { word: "Light", dots: 1, label: "Light · 1 dot", color: "#4da3e8", pct: 34 },
  12: { word: "Medium", dots: 2, label: "Medium · 2 dots", color: "#e0b34a", pct: 67 },
  14: { word: "Strong", dots: 3, label: "Strong · 3 dots", color: "#f6c453", pct: 100 },
};

function suaveMark(product) {
  if (normBrand(product && product.brand) !== "SUAVE") return null;
  const mg = Math.round(mgNumber(product));
  return SUAVE_MARKS[mg] || null;
}

function normBrand(name) {
  return String(name || "")
    .toUpperCase()
    .replace(/Ü/g, "U")
    .replace(/\s+/g, " ")
    .trim();
}

function normText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/ü/g, "u")
    .replace(/\d+(?:\.\d+)?\s*mg\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function mgNumber(product) {
  if (isCaffeineProduct(product)) {
    const caffeine = Number(caffeineAmount(product));
    return Number.isFinite(caffeine) && caffeine > 0 ? caffeine : 0;
  }
  const match = String((product && (product.nicotine || product.name)) || "").match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 999;
}

function flavourFromName(product) {
  let name = String((product && product.name) || "");
  const brand = String((product && product.brand) || "");
  if (brand && name.toLowerCase().startsWith(brand.toLowerCase())) {
    name = name.slice(brand.length);
  }
  return normText(name.replace(/^[\s\-–—:]+/, ""));
}

function splitToken(product) {
  const brand = normBrand(product && product.brand);
  const rule = SPLIT_RULES.find((item) => item.brand === brand);
  if (!rule) return "";
  const hay = normText(`${product.name || ""} ${product.slug || ""}`);
  const found = rule.tokens.filter((token) => new RegExp(`(?:^| )${token}(?: |$)`).test(hay));
  return found.join(" ");
}

function groupKey(product) {
  const slug = String((product && product.slug) || "").toLowerCase();
  if (NEVER_GROUP_SLUGS.includes(slug)) return `solo:${slug}`;
  const brand = normBrand(product && product.brand);
  const field = normText(product && product.flavour);
  const flavour = !field || field === "tobacco" ? flavourFromName(product) : field;
  const split = splitToken(product);
  const name = String((product && product.name) || "");
  const form = /\bpods?\b/i.test(name) ? "pod" : /\bkit\b/i.test(name) ? "kit" : "";
  return [brand, flavour || flavourFromName(product), split, form].filter(Boolean).join("|");
}

function displayName(name, brand) {
  const brandText = String(brand || "");
  let text = String(name || "");
  if (/\bgrant\b/i.test(text) || /\bgrant\b/i.test(brandText)) {
    text = text.replace(/\bgrant\b/gi, "Garant");
  }
  return text;
}

function displayBrand(brand) {
  const text = String(brand || "");
  return /\bgrant\b/i.test(text) ? text.replace(/\bgrant\b/gi, "Garant") : text;
}

function bandOf(product) {
  if (isCaffeineProduct(product)) {
    return { key: "", color: "#2563eb", label: "Caffeine", pct: 0 };
  }
  const tier = tierOf(product);
  return { key: tier.id, color: tier.color, label: tier.label, pct: tier.pct };
}

const CUBA_PACKSHOTS = Object.assign(
  {},
  require("../cuba-images-map.json"),
  require("../cuba-images-missing-map.json")
);

function positivePrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

function variantPrice(variant) {
  return positivePrice(variant && variant.discountPrice) || positivePrice(variant && variant.price);
}

function officialPackshot(product) {
  const slug = String((product && product.slug) || "").toLowerCase();
  if (NORDIC_PACKSHOT_SLUGS.includes(slug)) return `/images/nordic/${slug}.png`;
  return "";
}

function applyOfficialImage(product) {
  if (!product) return product;
  const packshot = officialPackshot(product);
  if (packshot) {
    product.images = [packshot];
    return product;
  }
  const slug = String(product.slug || "").toLowerCase();
  const cuba = CUBA_PACKSHOTS[slug];
  if (cuba && !(product.images && product.images[0])) product.images = [cuba];
  return product;
}

function displayImage(product) {
  applyOfficialImage(product);
  return (product && product.images && product.images[0]) || "";
}

function variantPayload(variant, siblings) {
  const band = bandOf(variant);
  const mark = suaveMark(variant);
  const price = variantPrice(variant);
  const device = variant && variant.kind === "device";
  const vape = variant && variant.kind === "vape";
  const caffeine = isCaffeineProduct(variant);
  const nonPouch = device || vape;
  return {
    id: String(variant._id),
    slug: variant.slug || "",
    mg: nonPouch ? 0 : mgNumber(variant),
    strength: nonPouch || caffeine ? "" : (variant.strength || ""),
    strengthKey: nonPouch || caffeine ? "" : band.key,
    color: nonPouch ? "#d4a017" : (mark ? mark.color : band.color),
    label: nonPouch ? "" : (caffeine ? "Caffeine" : (mark ? mark.label : band.label)),
    pct: nonPouch || caffeine ? 0 : (mark ? mark.pct : band.pct),
    stock: Number(variant.stock || 0),
    image: displayImage(variant),
    name: displayName(variant.name, variant.brand),
    price,
    listPrice: Number(variant.price || 0),
    nicotine: caffeine ? "" : (variant.nicotine || ""),
    caffeine: caffeine ? caffeineAmount(variant) : "",
  };
}

function prepareCards(products) {
  return groupProducts(products).map((group) => {
    const card = group.product;
    card.name = displayName(card.name, card.brand);
    card.brand = displayBrand(card.brand);
    card.mgVariants = group.variants.map((variant) => variantPayload(variant, group.variants));
    return card;
  });
}

function groupProducts(products) {
  const hidden = new Set(EXCLUDE_SLUGS);
  const buckets = new Map();
  const order = [];
  (products || []).forEach((product) => {
    if (!product || hidden.has(String(product.slug || "").toLowerCase()) || isHiddenProduct(product)) return;
    applyOfficialImage(product);
    const key = groupKey(product);
    if (!buckets.has(key)) {
      buckets.set(key, []);
      order.push(key);
    }
    buckets.get(key).push(product);
  });
  return order.map((key) => {
    const variants = buckets.get(key).slice().sort((a, b) => mgNumber(a) - mgNumber(b) || String(a.name).localeCompare(String(b.name)));
    const product = variants.find((item) => Number(item.stock) > 0) || variants[0];
    return { key, product, variants };
  });
}

module.exports = {
  EXCLUDE_SLUGS,
  NEVER_GROUP_SLUGS,
  SPLIT_RULES,
  NORDIC_PACKSHOT_SLUGS,
  normBrand,
  applyOfficialImage,
  groupKey,
  mgNumber,
  bandOf,
  displayName,
  displayBrand,
  displayImage,
  groupProducts,
  prepareCards,
  suaveMark,
};
