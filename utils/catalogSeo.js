const { tierOf } = require("./strength");
const { isCaffeineProduct, caffeineAmount } = require("./caffeineProduct");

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

function isVapeProduct(product) {
  const kind = String(product?.kind || "").toLowerCase();
  const category = String(product?.category || "");
  return kind === "vape" || /^vapes?$/i.test(category) || /^ignite$/i.test(String(product?.brand || "").trim());
}

function strengthMg(product) {
  const raw = cleanText(product?.nicotine).replace(/mg/i, "").trim();
  if (!raw || !/\d/.test(raw)) return "";
  return `${raw}mg`;
}

function pouchFlavour(product) {
  const brand = cleanText(product?.brand);
  let flavour = cleanText(product?.flavour);
  if (!flavour) {
    flavour = cleanText(product?.name);
    if (brand) {
      const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      flavour = flavour.replace(new RegExp("^" + escaped + "\\s*[-–—:]?\\s*", "i"), "");
    }
  }
  flavour = flavour.replace(/\b\d+(?:\.\d+)?\s*mg\b/gi, " ").replace(/\s+/g, " ").trim();
  return titleCase(flavour);
}

function caffeineMg(product) {
  if (!isCaffeineProduct(product)) return "";
  const raw = caffeineAmount(product) || cleanText(product?.caffeine).replace(/mg/i, "").trim();
  if (!raw || !/\d/.test(raw)) return "";
  return `${raw}mg`;
}

function buildProductTitle(product) {
  if (caffeineMg(product)) {
    const brand = titleCase(product.brand);
    const flavour = pouchFlavour(product);
    return `${brand} ${flavour} ${caffeineMg(product)} Caffeine Pouches | Snus Village London`;
  }
  if (isVapeProduct(product)) {
    const name = cleanText(product.name) || "Ignite vape";
    const form = /\bpods?\b/i.test(name) ? "" : /\bkit\b/i.test(name) ? "" : " Vape";
    return `${name}${form} | Snus Village London`;
  }
  if (product.kind === "device") {
    const name = cleanText(product.name) || titleCase(product.brand) || "Device";
    return `${name} | Snus Village London`;
  }

  const brand = brandLabel(product.brand);
  const flavour = pouchFlavour(product);
  const strength = strengthMg(product);
  const flavourHasStrength = strength && new RegExp(`\\b${strength.replace(".", "\\.")}\\b`, "i").test(flavour);
  const head = [brand, flavour, flavourHasStrength ? "" : strength, "Nicotine Pouches"].filter(Boolean).join(" ");
  return `${head} | Snus Village London`;
}

function buildProductMetaDescription(product) {
  const name = cleanText(product.name);
  if (caffeineMg(product)) {
    const brand = titleCase(product.brand);
    const flavour = pouchFlavour(product);
    return `Buy ${brand} ${flavour} caffeine pouches (${caffeineMg(product)} caffeine, no nicotine) at Snus Village. Pay & Collect at Edgware Road and local hand delivery. 18+ only.`;
  }
  if (isVapeProduct(product)) {
    const model = (name.match(/\b(P\d+)\b/i) || [])[1] || "";
    const pod = /\bpods?\b/i.test(name);
    const subject = name || "Ignite vape";
    const detail = pod && model ? `, refill pods for the Ignite ${model.toUpperCase()} kit` : "";
    return `Buy the genuine ${subject}${detail} at Snus Village. Pay & Collect at Edgware Road and local hand delivery. 18+ only.`;
  }
  if (product.kind === "device") {
    return `Buy the genuine ${name || "device"} at Snus Village. 5 London shops, Pay & Collect at Edgware Road and local hand delivery. 18+ only.`;
  }

  const brand = brandLabel(product.brand);
  const flavour = pouchFlavour(product);
  const strength = strengthMg(product);
  const label = cleanText(tierOf(product).label);
  const pouches = Number(product.pouchesPerCan) > 0 ? `${Number(product.pouchesPerCan)} pouches/can` : "";
  const facts = [strength, label, pouches].filter(Boolean);
  const who = [brand, flavour].filter(Boolean).join(" ");
  const detail = facts.length ? ` (${facts.join(", ")})` : "";
  return `Buy genuine ${who}${detail} at Snus Village. 5 London shops, Pay & Collect at Edgware Road & local hand delivery. 18+ only.`;
}

function brandLabel(brand) {
  const text = cleanText(brand);
  if (/^ki(\s+village)?$/i.test(text)) return "KI Village";
  return titleCase(text);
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
    .filter((product) => !isCaffeineProduct(product))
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
function isWhiteFoxBrand(brand) {
  return /^white\s*fox$/i.test(cleanText(brand));
}

function whiteFoxFacts(products) {
  const list = products || [];
  const flavours = catalogueFlavours(list, false);
  const mgText = catalogueMgRange(list);
  const prices = list
    .map((product) => Number(product.discountPrice > 0 ? product.discountPrice : product.price))
    .filter((value) => Number.isFinite(value) && value > 0);
  const uniquePrices = Array.from(new Set(prices.map((value) => value.toFixed(2))));
  let priceText = "";
  if (uniquePrices.length === 1) priceText = `£${Number(uniquePrices[0]).toFixed(2).replace(/\.00$/, "")}`;
  else if (prices.length) priceText = `from £${Math.min(...prices).toFixed(2).replace(/\.00$/, "")}`;
  return {
    flavours,
    flavourText: joinFlavourList(flavours, false),
    mgText,
    priceText,
  };
}

function whiteFoxMetaDescription(products) {
  const facts = whiteFoxFacts(products);
  const bits = ["Buy White Fox snus and nicotine pouches in London"];
  if (facts.flavourText) bits[0] += `. ${facts.flavourText}`;
  if (facts.mgText) bits.push(facts.mgText);
  bits.push("5 shops. 18+.");
  return truncate(bits.join(". ").replace("London. ", "London. "), 160);
}

function whiteFoxIntro(products) {
  const facts = whiteFoxFacts(products);
  let text = "White Fox is a tobacco-free, all-white nicotine pouch. Snus Village is the official London home of White Fox";
  if (facts.flavourText) text += ` and stocks ${facts.flavourText}`;
  if (facts.mgText) text += `, from ${facts.mgText.replace(" to ", " to ")}`;
  text += ".";
  if (facts.priceText) text += ` Cans are ${facts.priceText}.`;
  text += " Visit Oxford Street, 89 Edgware Road (W2 2HX), Camden Town, Angel or Soho, or order online for hand delivery within 2 miles of Edgware Road, or free Pay and Collect from Edgware Road. Adults 18 and over.";
  return text;
}

function brandMetaDescription(brand, products) {
  if (isWhiteFoxBrand(brand)) return whiteFoxMetaDescription(products);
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
  if (isWhiteFoxBrand(brand)) return whiteFoxIntro(products);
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
    .filter((product) => !isCaffeineProduct(product))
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
  isWhiteFoxBrand,
  whiteFoxFacts,
  brandLabel,
  cleanText,
};
