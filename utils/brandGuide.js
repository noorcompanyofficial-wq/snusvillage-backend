const { cleanText, brandLabel } = require("./catalogSeo");
const { isCaffeineProduct } = require("./caffeineProduct");

const SHOP_SNUS_ANSWER =
  "Traditional tobacco snus cannot legally be sold in the UK. Tobacco-free nicotine pouches, which people often call snus, are sold to adults aged 18 and over. Snus Village sells tobacco-free nicotine pouches.";

function brandKey(brand) {
  return cleanText(brand).toLowerCase();
}

function isGuideBrand(brand) {
  return ["iceberg", "velo", "nordic spirit"].includes(brandKey(brand));
}

function uniqueFlavours(products) {
  const seen = new Set();
  const flavours = [];
  (products || []).forEach((product) => {
    const flavour = cleanText(product.flavour);
    const key = flavour.toLowerCase();
    if (!flavour || seen.has(key)) return;
    seen.add(key);
    flavours.push(flavour);
  });
  return flavours.sort((a, b) => a.localeCompare(b));
}

function nicotineStrengths(products) {
  const values = new Set();
  (products || []).forEach((product) => {
    if (isCaffeineProduct(product)) return;
    const mg = Number(String(product.nicotine || "").replace(/[^\d.]/g, ""));
    if (Number.isFinite(mg) && mg > 0) values.add(mg);
  });
  return Array.from(values).sort((a, b) => a - b);
}

function dotLabels(products) {
  const values = new Set();
  (products || []).forEach((product) => {
    const match = String(product.name || "").match(/\b(\d+)\s*dots?\b/i);
    if (match) values.add(Number(match[1]));
  });
  return Array.from(values).sort((a, b) => a - b);
}

function joinList(items) {
  if (!items.length) return "";
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function strengthSentence(products) {
  const mgs = nicotineStrengths(products).map((mg) => `${mg}mg`);
  const dots = dotLabels(products).map((dot) => `${dot} dot${dot === 1 ? "" : "s"}`);
  const parts = [];
  if (mgs.length) parts.push(`nicotine strengths on these cans are ${joinList(mgs)}`);
  if (dots.length) parts.push(`the cans also show ${joinList(dots)}`);
  if (!parts.length) return "";
  return parts.join(", and ") + ".";
}

function introFor(brand, products) {
  const label = brandLabel(brand);
  const flavours = uniqueFlavours(products);
  const flavourText = flavours.length ? joinList(flavours) : "";
  const strengths = strengthSentence(products);
  const caffeine = (products || []).filter((product) => isCaffeineProduct(product));
  const key = brandKey(brand);

  if (key === "nordic spirit") {
    return [
      "Nordic Spirit at Snus Village is a tobacco-free nicotine pouch. The site describes these pouches as nicotine portions with no tobacco leaf in the pouch. Strength on the cans is shown as dots, and the product pages match that dot count to the milligram figure.",
      flavours.length ? `The catalogue currently lists ${flavours.length} Nordic Spirit flavour${flavours.length === 1 ? "" : "s"}, shown below with the strengths on those cans.` : "",
      strengths ? `On this page, ${strengths}` : "",
      "Snus Village sells genuine products only. Nordic Spirit is available from the five London shops: Oxford Street, Edgware Road, Camden Town, Angel and Soho. The Edgware Road shop is at 89 Edgware Road, London, W2 2HX.",
      "Online orders are not sent by post. Hand delivery is only within 2 miles of Edgware Road. Pay and Collect is free from Edgware Road only.",
      "These products contain nicotine, which is addictive. Sales are for adults aged 18 and over. This page does not make health claims.",
    ].filter(Boolean).join(" ");
  }

  if (key === "velo") {
    return [
      "VELO at Snus Village is sold as tobacco-free nicotine pouches for adults aged 18 and over. This page lists the VELO cans currently in the Snus Village catalogue. It does not add flavours or strengths that are not on those product records.",
      flavours.length ? `The catalogue currently lists ${flavours.length} VELO flavour${flavours.length === 1 ? "" : "s"}, shown below with the strengths on those cans.` : "",
      strengths ? `On this page, ${strengths}` : "",
      "Snus Village sells genuine products only. VELO is available from the five London shops: Oxford Street, Edgware Road, Camden Town, Angel and Soho. The Edgware Road shop is at 89 Edgware Road, London, W2 2HX.",
      "Online orders are not sent by post. Hand delivery is only within 2 miles of Edgware Road. Pay and Collect is free from Edgware Road only.",
      "These products contain nicotine, which is addictive. This page does not make health claims.",
    ].filter(Boolean).join(" ");
  }

  return [
    `${label} at Snus Village is sold as tobacco-free nicotine pouches for adults aged 18 and over. This page lists the ${label} cans currently in the Snus Village catalogue. Flavours and strengths below come from those product records.`,
    flavours.length ? `The catalogue currently lists ${flavours.length} ${label} flavour${flavours.length === 1 ? "" : "s"}, shown below with the strengths on those cans.` : "",
    strengths ? `On this page, ${strengths}` : "",
    caffeine.length ? `${caffeine.map((product) => cleanText(product.name)).join(", ")} ${caffeine.length === 1 ? "is" : "are"} marked as caffeine on the site, so ${caffeine.length === 1 ? "it is" : "they are"} not counted in the nicotine strengths.` : "",
    "Snus Village sells genuine products only. Iceberg is available from the five London shops: Oxford Street, Edgware Road, Camden Town, Angel and Soho. The Edgware Road shop is at 89 Edgware Road, London, W2 2HX.",
    "Online orders are not sent by post. Hand delivery is only within 2 miles of Edgware Road. Pay and Collect is free from Edgware Road only.",
    "These products contain nicotine, which is addictive. This page does not make health claims.",
  ].filter(Boolean).join(" ");
}

function faqsFor(brand, products) {
  const label = brandLabel(brand);
  const flavours = uniqueFlavours(products);
  const strengths = strengthSentence(products);
  return [
    {
      question: `Which ${label} flavours does Snus Village list?`,
      answer: flavours.length
        ? `The ${label} flavours in the catalogue are ${joinList(flavours)}.`
        : `The ${label} page lists the cans currently in the Snus Village catalogue.`,
    },
    {
      question: `What strengths are on the ${label} cans?`,
      answer: strengths
        ? `On the ${label} cans listed here, ${strengths}`
        : `Strengths are shown on each ${label} product in the catalogue.`,
    },
    {
      question: `How can I get ${label} from Snus Village?`,
      answer: `${label} is sold at the five London shops: Oxford Street, Edgware Road, Camden Town, Angel and Soho. Hand delivery is only within 2 miles of Edgware Road. Pay and Collect is free from Edgware Road only. There is no postal delivery. Sales are for adults aged 18 and over.`,
    },
  ];
}

function brandGuide(brand, products) {
  if (!isGuideBrand(brand)) return null;
  return {
    intro: introFor(brand, products),
    flavours: uniqueFlavours(products),
    strengths: nicotineStrengths(products).map((mg) => `${mg}mg`),
    dots: dotLabels(products),
    faqs: faqsFor(brand, products),
  };
}

module.exports = {
  SHOP_SNUS_ANSWER,
  brandGuide,
  isGuideBrand,
};
