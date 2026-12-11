const { tierOf } = require("./strength");

const PAGE_SIZE = 24;

function cleanText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function brandKey(name) {
  return cleanText(name)
    .toUpperCase()
    .replace(/&/g, " AND ")
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function categoryLabel(name) {
  const text = cleanText(name);
  const key = brandKey(text);
  if (key === "KI" || key === "KI VILLAGE") return "KI Village";
  return text;
}

function brandSlug(name) {
  const key = brandKey(name);
  if (key === "KI" || key === "KI VILLAGE") return "ki-village";
  return cleanText(name)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function brandPath(name) {
  const slug = brandSlug(name);
  return slug ? `/brand/${slug}` : "/shop";
}

function pageNumber(value) {
  const page = Number.parseInt(value || "1", 10);
  if (!Number.isFinite(page) || page < 1) return 1;
  return page;
}

// Anything other than ?page= is a facet, sort, or search. Those URLs stay
// usable for shoppers and are kept out of the index.
function isFacetedQuery(query = {}) {
  return Object.keys(query).some((key) => {
    if (key === "page") return false;
    return cleanText(query[key]) !== "";
  });
}

function truncate(value, maxLength) {
  const text = cleanText(value);
  if (text.length <= maxLength) return text;
  const clipped = text.slice(0, maxLength - 1);
  const lastStop = Math.max(clipped.lastIndexOf("."), clipped.lastIndexOf(","));
  if (lastStop > 80) return clipped.slice(0, lastStop + 1);
  return clipped.replace(/\s+\S*$/, "").trim() + ".";
}

function titleCase(value) {
  return cleanText(value)
    .toLowerCase()
    .replace(/\b[a-z0-9]/g, (letter) => letter.toUpperCase());
}

function seoBrand(brand) {
  if (brandKey(brand) === "KI") return "KI";
  return titleCase(brand);
}

function flavourLead(product) {
  const brand = cleanText(product.brand);
  const name = cleanText(product.name);
  let lead = name;
  if (brand) {
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    lead = name.replace(new RegExp("^" + escaped + "\\s*[-–—:]?\\s*", "i"), "");
  }
  return titleCase(lead || product.flavour || brand || "Nicotine pouch");
}

function buildProductTitle(product) {
  const brand = seoBrand(product.brand);
  const mg = cleanText(product.nicotine).replace(/mg/i, "");
  let lead = flavourLead(product);
  if (mg) lead = lead.replace(new RegExp("\\s+" + mg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*mg$", "i"), "");
  const head = product.kind === "device" ? lead : `${lead} Nicotine Pouches`;
  const parts = [head];
  if (brand && !head.toLowerCase().includes(brand.toLowerCase())) parts.push(brand);
  if (mg) parts.push(`${mg}mg`);
  return truncate(parts.join(" | "), 70);
}

function buildProductMetaDescription(product) {
  const brand = seoBrand(product.brand || "Snus Village");
  const flavour = titleCase(product.flavour) || cleanText(product.name);
  const mg = cleanText(product.nicotine).replace(/mg/i, "");
  const strength = cleanText(tierOf(product).label);
  const format = cleanText(product.format);
  const pouches = Number(product.pouchesPerCan) > 0 ? `${product.pouchesPerCan} pouches per can` : "";
  const name = cleanText(product.name);
  const mini = /\bmini\b/i.test(name) ? "mini" : "";
  const dotMatch = name.match(/\b(\d+)\s*dots?\b/i);
  const dots = dotMatch ? `${dotMatch[1]}-dot` : "";
  const kind = product.kind === "device" ? "heated device" : [mini, dots, format].filter(Boolean).join(" ") || "nicotine pouches";
  const lead = [brand, flavour].filter(Boolean).join(" ");
  const facts = [mg ? `${mg}mg` : "", strength ? `${strength} strength` : "", kind, pouches].filter(Boolean);
  return truncate(
    `${lead}${facts.length ? ": " + facts.join(", ") : ""}. For adults 18 and over. Hand delivery within 2 miles of Edgware Road, or Pay and Collect at the shop.`,
    160
  );
}

function brandIntro(brand, products) {
  if (brandKey(brand) === "KI" || brandKey(brand) === "KI VILLAGE") {
    return "KI Village is the KI Origin Collection: five chef-crafted nicotine pouch flavours, naturally sweetened with monk fruit. Hokkaido Mint, Yuzu Mint, Satsuma Citrus, Tokyo Cola and Maple Coffee, each in 3mg and 9mg, 18 pouches per tin. For adults 18 and over.";
  }
  const flavours = [];
  const seen = new Set();
  products.forEach((product) => {
    const flavour = cleanText(product.flavour);
    const key = flavour.toLowerCase();
    if (!flavour || seen.has(key)) return;
    seen.add(key);
    flavours.push(flavour);
  });
  const mgs = products
    .map((product) => Number(String(product.nicotine || "").replace(/[^\d.]/g, "")))
    .filter((value) => Number.isFinite(value) && value > 0);
  const count = products.length;
  let text = `${brand} at Snus Village: ${count} ${count === 1 ? "product" : "products"}`;
  if (flavours.length) {
    const shown = flavours.slice(0, 8).join(", ");
    text += `, including ${shown}`;
    if (flavours.length > 8) text += ` and ${flavours.length - 8} more`;
  }
  if (mgs.length) {
    const min = Math.min(...mgs);
    const max = Math.max(...mgs);
    text += min === max ? `. Nicotine ${min}mg` : `. Nicotine from ${min}mg to ${max}mg`;
  }
  return text + ". For adults 18 and over.";
}

module.exports = {
  PAGE_SIZE,
  brandSlug,
  brandPath,
  categoryLabel,
  pageNumber,
  isFacetedQuery,
  buildProductTitle,
  buildProductMetaDescription,
  brandIntro,
  cleanText,
};
