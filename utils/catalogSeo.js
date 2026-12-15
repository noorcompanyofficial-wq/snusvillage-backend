const { tierOf } = require("./strength");

const PAGE_SIZE = 24;

function cleanText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function brandSlug(name) {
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
  const brand = titleCase(product.brand);
  const mg = cleanText(product.nicotine).replace(/mg/i, "");
  let lead = flavourLead(product);
  if (mg) lead = lead.replace(new RegExp("\\s+" + mg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*mg$", "i"), "");
  const head = product.kind === "device"
    ? lead
    : product.kind === "vape"
      ? (/\b(kit|pods?)\b/i.test(cleanText(product.name))
        ? cleanText(product.name)
        : `${cleanText(product.name) || lead} Disposable Vape`)
      : `${lead} Nicotine Pouches`;
  const parts = [head];
  if (brand && !head.toLowerCase().includes(brand.toLowerCase())) parts.push(brand);
  if (mg) parts.push(`${mg}mg`);
  return truncate(parts.join(" | "), 70);
}

function buildProductMetaDescription(product) {
  const brand = titleCase(product.brand || "Snus Village");
  const flavour = titleCase(product.flavour) || (product.kind === "vape" ? "" : cleanText(product.name));
  const mg = cleanText(product.nicotine).replace(/mg/i, "");
  const strength = product.kind === "vape" || product.kind === "device" ? "" : cleanText(tierOf(product).label);
  const format = cleanText(product.format);
  const pouches = Number(product.pouchesPerCan) > 0 ? `${product.pouchesPerCan} pouches per can` : "";
  const name = cleanText(product.name);
  const mini = /\bmini\b/i.test(name) ? "mini" : "";
  const dotMatch = name.match(/\b(\d+)\s*dots?\b/i);
  const dots = dotMatch ? `${dotMatch[1]}-dot` : "";
  const kind = product.kind === "device"
    ? "heated device"
    : product.kind === "vape"
      ? (/\bpods?\b/i.test(name) ? "refill pods" : /\bkit\b/i.test(name) ? "kit" : "disposable vape")
      : [mini, dots, format].filter(Boolean).join(" ") || "nicotine pouches";
  const lead = product.kind === "vape"
    ? (cleanText(product.name) || brand)
    : [brand, flavour].filter(Boolean).join(" ");
  const facts = [mg ? `${mg}mg` : "", strength ? `${strength} strength` : "", kind, pouches].filter(Boolean);
  return truncate(
    `${lead}${facts.length ? ": " + facts.join(", ") : ""}. For adults 18 and over. Hand delivery within 2 miles of Edgware Road, or Pay and Collect at the shop.`,
    160
  );
}

function brandLabel(brand) {
  return titleCase(brand);
}

function catalogueFlavours(products, devices) {
  const flavours = [];
  const seen = new Set();
  (products || []).forEach((product) => {
    const flavour = titleCase(devices ? product.name || product.flavour : product.flavour);
    const key = flavour.toLowerCase();
    if (!flavour || key === "tobacco" || seen.has(key)) return;
    seen.add(key);
    flavours.push(flavour);
  });
  return flavours;
}

function catalogueMgRange(products) {
  const mgs = (products || [])
    .map((product) => Number(String(product.nicotine || "").replace(/[^\d.]/g, "")))
    .filter((value) => Number.isFinite(value) && value > 0);
  if (!mgs.length) return "";
  const min = Math.min(...mgs);
  const max = Math.max(...mgs);
  return min === max ? `${min}mg` : `${min}mg to ${max}mg`;
}

function joinFlavourList(flavours, more) {
  if (!flavours.length) return "";
  if (more) return `${flavours.join(", ")} and more`;
  if (flavours.length === 1) return flavours[0];
  return `${flavours.slice(0, -1).join(", ")} and ${flavours[flavours.length - 1]}`;
}

// Sentence-case meta description from the products actually on the brand
// page. New brands pick this up without a hand-written blurb.
function brandMetaDescription(brand, products) {
  const list = products || [];
  const label = brandLabel(brand);
  const devices = list.length > 0 && list.every((product) => product.kind === "device");
  const vapes = list.length > 0 && list.every((product) => product.kind === "vape");
  const kitsAndPods = vapes && list.every((product) => /\b(kit|pods?)\b/i.test(product.name || ""));
  const noun = kitsAndPods ? "kits and refill pods" : vapes ? "disposable vapes" : devices ? "heated devices" : "nicotine pouches";
  const flavours = catalogueFlavours(list, devices || vapes);
  const mgText = vapes || devices ? "" : catalogueMgRange(list);
  const tail = "Visit our 5 London shops. 18+ only.";
  const head = `Buy ${label} ${noun} in the UK at Snus Village`;
  const options = [];
  const most = Math.min(6, flavours.length);
  for (let count = most; count >= 0; count -= 1) {
    const shown = flavours.slice(0, count);
    const listText = joinFlavourList(shown, flavours.length > count);
    let sentence = head;
    if (listText) sentence += `: ${listText}`;
    if (mgText) sentence += listText ? `, ${mgText}` : `: ${mgText}`;
    sentence += `. ${tail}`;
    options.push(sentence);
  }
  const inRange = options.find((sentence) => sentence.length >= 150 && sentence.length <= 160);
  if (inRange) return inRange;
  const under = options.filter((sentence) => sentence.length <= 160).sort((a, b) => b.length - a.length);
  if (under.length) return under[0];
  return truncate(options[options.length - 1] || `${head}. ${tail}`, 160);
}

function brandIntro(brand, products) {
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
  const vapes = count > 0 && products.every((product) => product.kind === "vape");
  const kitsAndPods = vapes && products.every((product) => /\b(kit|pods?)\b/i.test(product.name || ""));
  const noun = kitsAndPods
    ? "kits and refill pods"
    : vapes
      ? (count === 1 ? "disposable vape" : "disposable vapes")
      : (count === 1 ? "product" : "products");
  let text = kitsAndPods
    ? `${brand} at Snus Village: kits and refill pods`
    : `${brand} at Snus Village: ${count} ${noun}`;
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
  pageNumber,
  isFacetedQuery,
  buildProductTitle,
  buildProductMetaDescription,
  brandIntro,
  brandMetaDescription,
  cleanText,
};
