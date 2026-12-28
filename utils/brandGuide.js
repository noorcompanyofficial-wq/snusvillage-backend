const { cleanText, brandLabel } = require("./catalogSeo");
const { isCaffeineProduct } = require("./caffeineProduct");

function titleCase(value) {
  return cleanText(value)
    .toLowerCase()
    .replace(/\b[a-z0-9]/g, (letter) => letter.toUpperCase());
}

const SHOP_SNUS_ANSWER =
  "Traditional tobacco snus cannot legally be sold in the UK. Tobacco-free nicotine pouches, which people often call snus, are sold to adults aged 18 and over. Snus Village sells tobacco-free nicotine pouches.";

function brandKey(brand) {
  return cleanText(brand).toLowerCase();
}

function isGuideBrand(brand) {
  return ["iceberg", "velo", "nordic spirit"].includes(brandKey(brand));
}

function productSources(product) {
  const variants = Array.isArray(product && product.mgVariants) ? product.mgVariants : [];
  return [product].concat(variants).filter(Boolean);
}

function uniqueFlavours(products) {
  const seen = new Set();
  const flavours = [];
  (products || []).forEach((product) => {
    const flavour = titleCase(product.flavour);
    const key = flavour.toLowerCase();
    if (!flavour || seen.has(key)) return;
    seen.add(key);
    flavours.push(flavour);
  });
  return flavours.sort((a, b) => a.localeCompare(b));
}

function nicotineMg(value) {
  const mg = Number(String(value || "").replace(/[^\d.]/g, ""));
  return Number.isFinite(mg) && mg > 0 ? mg : 0;
}

function nicotineStrengths(products) {
  const values = new Set();
  (products || []).forEach((product) => {
    if (isCaffeineProduct(product)) return;
    productSources(product).forEach((source) => {
      if (isCaffeineProduct(source)) return;
      const mg = nicotineMg(source.nicotine);
      if (mg) values.add(mg);
    });
  });
  return Array.from(values).sort((a, b) => a - b);
}

function dotLabels(products) {
  const values = new Set();
  (products || []).forEach((product) => {
    productSources(product).forEach((source) => {
      const match = String(source.name || "").match(/\b(\d+)\s*dots?\b/i);
      if (match) values.add(Number(match[1]));
    });
  });
  return Array.from(values).sort((a, b) => a - b);
}

function caffeineNames(products) {
  const seen = new Set();
  const names = [];
  (products || []).forEach((product) => {
    if (!isCaffeineProduct(product)) return;
    const name = titleCase(product.flavour || product.name);
    const key = name.toLowerCase();
    if (!name || seen.has(key)) return;
    seen.add(key);
    names.push(name);
  });
  return names;
}

function introFor(brand, products) {
  const key = brandKey(brand);
  const caffeine = caffeineNames(products);

  if (key === "nordic spirit") {
    return [
      "Nordic Spirit pouches at Snus Village are tobacco-free. Each pouch contains nicotine and no tobacco leaf.",
      "The range covers mint, berry and fruit flavours, plus a few sharper options. Mini cans are sold alongside the regular cans. Strength is shown in milligrams per pouch, and the cans also carry a dot rating.",
      "Snus Village sells genuine Nordic Spirit from five London shops: Oxford Street, Edgware Road, Camden Town, Angel and Soho. The Edgware Road shop is at 89 Edgware Road, London, W2 2HX.",
      "Online orders are not sent by post. Hand delivery is only within 2 miles of Edgware Road. Pay and Collect is free from Edgware Road only.",
      "These products contain nicotine, which is addictive. Sales are for adults aged 18 and over.",
    ].join(" ");
  }

  if (key === "velo") {
    return [
      "VELO pouches at Snus Village are tobacco-free nicotine pouches for adults aged 18 and over.",
      "The range is built around mint, fruit and ice flavours. Each product shows its nicotine strength in milligrams per pouch, and some cans also carry a dot rating.",
      "Snus Village sells genuine VELO from five London shops: Oxford Street, Edgware Road, Camden Town, Angel and Soho. The Edgware Road shop is at 89 Edgware Road, London, W2 2HX.",
      "Online orders are not sent by post. Hand delivery is only within 2 miles of Edgware Road. Pay and Collect is free from Edgware Road only.",
      "These products contain nicotine, which is addictive.",
    ].join(" ");
  }

  const caffeineNote = caffeine.length
    ? " Iceberg Energy pouches are caffeine pouches, and those products show caffeine rather than a nicotine strength."
    : "";

  return [
    "Iceberg nicotine pouches at Snus Village are tobacco-free and sold to adults aged 18 and over.",
    `The range includes gum, mint and fruit flavours, with nicotine shown in milligrams per pouch.${caffeineNote}`,
    "Snus Village sells genuine Iceberg from five London shops: Oxford Street, Edgware Road, Camden Town, Angel and Soho. The Edgware Road shop is at 89 Edgware Road, London, W2 2HX.",
    "Online orders are not sent by post. Hand delivery is only within 2 miles of Edgware Road. Pay and Collect is free from Edgware Road only.",
    "Nicotine pouches contain nicotine, which is addictive.",
  ].join(" ");
}

function faqsFor(brand, products) {
  const label = brandLabel(brand);
  const key = brandKey(brand);
  const dots = dotLabels(products);
  const caffeine = caffeineNames(products);
  const shops = (name) =>
    `${name} is sold at Oxford Street, Edgware Road, Camden Town, Angel and Soho. Pay and Collect is free from Edgware Road only. Hand delivery is only within 2 miles of Edgware Road. There is no postal delivery. Sales are for adults aged 18 and over.`;

  if (key === "nordic spirit") {
    return [
      {
        question: "Are Nordic Spirit pouches tobacco-free?",
        answer: "Yes. The Nordic Spirit pouches sold here contain nicotine and no tobacco leaf. They are for adults aged 18 and over.",
      },
      {
        question: "How is Nordic Spirit strength shown?",
        answer: "Each product shows nicotine in milligrams per pouch. Nordic Spirit cans also carry a dot rating, which is a separate marking from that milligram figure.",
      },
      {
        question: "Where can I buy Nordic Spirit?",
        answer: shops("Nordic Spirit"),
      },
    ];
  }

  if (key === "velo") {
    return [
      {
        question: "Are VELO pouches tobacco-free?",
        answer: "Yes. VELO pouches sold here are tobacco-free nicotine pouches for adults aged 18 and over.",
      },
      {
        question: "How is VELO strength shown?",
        answer: dots.length
          ? "Each product shows nicotine in milligrams per pouch. Some VELO cans also carry a dot rating, which is a separate marking from the milligram figure."
          : "Each product shows nicotine in milligrams per pouch.",
      },
      {
        question: "Where can I buy VELO?",
        answer: shops("VELO"),
      },
    ];
  }

  return [
    {
      question: `Are ${label} pouches tobacco-free?`,
      answer: `Yes. ${label} nicotine pouches sold here are tobacco-free and for adults aged 18 and over.`,
    },
    {
      question: caffeine.length ? "Are the Iceberg Energy pouches nicotine pouches?" : `How is ${label} strength shown?`,
      answer: caffeine.length
        ? "No. The Energy pouches are caffeine pouches. Those products show caffeine in milligrams, not a nicotine strength."
        : "Each product shows nicotine in milligrams per pouch.",
    },
    {
      question: `Where can I buy ${label}?`,
      answer: shops(label),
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
