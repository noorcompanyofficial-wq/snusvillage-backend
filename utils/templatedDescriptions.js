// Rewrites the product descriptions that were one shared template.
// Matched by slug only. Price, stock, name and images are left alone.
// Missing slugs are skipped. Nothing is deleted.

const MG_WORDS = {
  3: "three",
  4: "four",
  6: "six",
  9: "nine",
  11: "eleven",
  17: "seventeen",
  20: "twenty",
};

const DOT_WORDS = { 1: "one", 2: "two", 3: "three", 4: "four", 6: "six" };

// slug, flavour, mg, dots, portion (moist|dry), mini
const NORDIC = [
  ["nordic-spirit-blueberry-2-dot", "blueberry", 6, 2, "moist", false],
  ["nordic-spirit-blueberry-3-dot", "blueberry", 9, 3, "moist", false],
  ["nordic-spirit-chilli-melon-3-dot", "chilli melon", 9, 3, "moist", false],
  ["nordic-spirit-dark-fizz-2-dot", "dark fizz", 6, 2, "moist", false],
  ["nordic-spirit-dark-fizz-3-dot", "dark fizz", 9, 3, "moist", false],
  ["nordic-spirit-forest-berries-2-dot", "forest berries", 6, 2, "moist", false],
  ["nordic-spirit-forest-berries-3-dot", "forest berries", 9, 3, "moist", false],
  ["nordic-spirit-frosty-berry-3-dot", "frosty berry", 9, 3, "moist", false],
  ["nordic-spirit-frosty-berry-4-dot", "frosty berry", 11, 4, "moist", false],
  ["nordic-spirit-frosty-berry-6-dot", "frosty berry", 17, 6, "moist", false],
  ["nordic-spirit-frosty-mint-3-dot", "frosty mint", 9, 3, "moist", false],
  ["nordic-spirit-frosty-mint-4-dot", "frosty mint", 11, 4, "moist", false],
  ["nordic-spirit-frosty-mint-6-dot", "frosty mint", 17, 6, "moist", false],
  ["nordic-spirit-icy-peppermint-4-dot", "icy peppermint", 11, 4, "moist", false],
  ["nordic-spirit-icy-peppermint-6-dot", "icy peppermint", 17, 6, "moist", false],
  ["nordic-spirit-icy-strawberry-2-dot", "icy strawberry", 6, 2, "moist", false],
  ["nordic-spirit-icy-strawberry-3-dot", "icy strawberry", 9, 3, "moist", false],
  ["nordic-spirit-icy-watermelon-2-dot", "icy watermelon", 6, 2, "moist", false],
  ["nordic-spirit-icy-watermelon-3-dot", "icy watermelon", 9, 3, "moist", false],
  ["nordic-spirit-jalapeno-lime-3-dot", "jalapeno lime", 9, 3, "moist", false],
  ["nordic-spirit-mint-2-dot", "mint", 6, 2, "dry", false],
  ["nordic-spirit-mint-3-dot", "mint", 9, 3, "dry", false],
  ["nordic-spirit-mint-4-dot", "mint", 11, 4, "dry", false],
  ["nordic-spirit-raspberry-2-dot", "raspberry", 6, 2, "moist", false],
  ["nordic-spirit-raspberry-3-dot", "raspberry", 9, 3, "moist", false],
  ["nordic-spirit-raspberry-mini-1-dot", "raspberry", 4, 1, "moist", true],
  ["nordic-spirit-spearmint-2-dot", "spearmint", 6, 2, "dry", false],
  ["nordic-spirit-spearmint-3-dot", "spearmint", 9, 3, "dry", false],
  ["nordic-spirit-spearmint-4-dot", "spearmint", 11, 4, "dry", false],
  ["nordic-spirit-spearmint-mini-2-dot", "spearmint", 3, 2, "dry", true],
  ["nordic-spirit-sweet-mint-2-dot", "sweet mint", 6, 2, "dry", false],
  ["nordic-spirit-sweet-mint-3-dot", "sweet mint", 9, 3, "dry", false],
  ["nordic-spirit-sweet-mint-4-dot", "sweet mint", 11, 4, "dry", false],
  ["nordic-spirit-sweet-mint-mini-1-dot", "sweet mint", 4, 1, "moist", true],
  ["nordic-spirit-tropical-mix-2-dot", "tropical mix", 6, 2, "moist", false],
  ["nordic-spirit-tropical-mix-3-dot", "tropical mix", 9, 3, "moist", false],
  ["nordic-spirit-watermelon-2-dot", "watermelon", 6, 2, "dry", false],
  ["nordic-spirit-watermelon-3-dot", "watermelon", 9, 3, "dry", false],
];

// slug, flavour, mg
const PABLO = [
  ["pablo-chill-3mg", "Chill", 3],
  ["pablo-chill-6mg", "Chill", 6],
  ["pablo-chill-9mg", "Chill", 9],
  ["pablo-classic-3mg", "Classic", 3],
  ["pablo-classic-6mg", "Classic", 6],
  ["pablo-classic-9mg", "Classic", 9],
  ["pablo-original-3mg", "Original", 3],
  ["pablo-original-6mg", "Original", 6],
  ["pablo-original-9mg", "Original", 9],
  ["pablo-smooth-3mg", "Smooth", 3],
  ["pablo-smooth-6mg", "Smooth", 6],
  ["pablo-smooth-9mg", "Smooth", 9],
  ["pablo-original-ice-cold-20mg", "Original Ice Cold", 20],
  ["pablo-original-red-20mg", "Original Red", 20],
  ["pablo-original-x-ice-cold-20mg", "Original X-Ice Cold", 20],
];

const NIC_NAC = [
  ["nic-nac-lozenges-3mg-blood-orange", "blood orange"],
  ["nic-nac-lozenges-3mg-grapefruit", "grapefruit"],
  ["nic-nac-lozenges-3mg-lemon", "lemon"],
  ["nic-nac-lozenges-3mg-peppermint", "peppermint"],
  ["nic-nac-lozenges-3mg-spearmint", "spearmint"],
];

const WARNING =
  "This product contains nicotine, which is addictive. For adults aged 18 and over only.";

function words(value) {
  return String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function hash(slug) {
  return [...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function titleFlavour(flavour) {
  return flavour.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function dotPhrase(dots) {
  const word = DOT_WORDS[dots];
  return dots === 1 ? `${word} dot` : `${word} dots`;
}

function mgPhrase(mg) {
  return `${MG_WORDS[mg]} milligrams (${mg}mg)`;
}

function nordicProduct(row) {
  const [slug, flavour, mg, dots, portion, mini] = row;
  return {
    slug,
    brand: "NORDIC SPIRIT",
    kind: "pouch",
    flavour,
    flavourTitle: titleFlavour(flavour),
    mg,
    dots,
    portion,
    mini,
    pouches: 20,
    format: mini ? "mini" : "standard",
  };
}

function pabloProduct(row) {
  const [slug, flavour, mg] = row;
  return {
    slug,
    brand: "PABLO",
    kind: "pouch",
    flavour,
    flavourTitle: flavour,
    mg,
    dots: 0,
    portion: "",
    mini: false,
    pouches: 20,
    format: "slim",
  };
}

function nicNacProduct(row) {
  const [slug, flavour] = row;
  return {
    slug,
    brand: "NIC NAC",
    kind: "lozenge",
    flavour,
    flavourTitle: titleFlavour(flavour),
    mg: 3,
    dots: 0,
    portion: "",
    mini: false,
    pouches: 20,
    format: "lozenge",
  };
}

const PRODUCTS = [
  ...NORDIC.map(nordicProduct),
  ...PABLO.map(pabloProduct),
  ...NIC_NAC.map(nicNacProduct),
];

function nordicBody(product, variant) {
  const name = `Nordic Spirit ${product.flavourTitle}`;
  const dots = dotPhrase(product.dots);
  const mg = mgPhrase(product.mg);
  const size = product.mini ? "mini" : "standard";
  const blocks = [
    [
      `${name} is a Nordic Spirit can marked with ${dots}. Each pouch is ${mg} of nicotine, and the can holds ${product.pouches} pouches.`,
      `Nordic Spirit prints strength as dots on the can. One dot is the lowest mark in this range and six dots is the highest. This can uses ${dots}.`,
      `Nordic Spirit portions are either moist or dry. ${name} at ${dots} is the ${product.portion} one. The size is ${size}: ${product.mini ? "the smaller mini pouch, not the regular portion of this flavour" : "the regular portion, not a mini"}.`,
      `The flavour name on the can is ${product.flavourTitle}. Nordic Spirit pouches are tobacco-free nicotine portions, with no tobacco leaf in the pouch.`,
    ],
    [
      `Look for ${dots} on the Nordic Spirit can if you want ${name} at ${mg} per pouch.`,
      `This is a ${product.portion} portion in the ${size} format. ${product.mini ? "Mini is the smaller pouch size Nordic Spirit uses for this flavour." : "It is not the mini size."} A full can is ${product.pouches} pouches.`,
      `${name} is filed under the flavour ${product.flavour}. The name is the flavour. No extra tasting claim is made here beyond that name.`,
      `Nordic Spirit is a tobacco-free nicotine pouch. Strength on these cans runs from one dot up to six dots. ${name} sits at ${dots}, which is ${mg}.`,
    ],
    [
      `${product.pouches} pouches of ${name} come in the can, each one ${mg}. The strength mark is ${dots}.`,
      `Portion style: ${product.portion}. Format: ${size}. ${product.mini ? `This is the mini ${product.flavour} pouch, not the regular portion of the same flavour.` : "This is the regular portion, not a mini."}`,
      `The flavour printed for this can is ${product.flavourTitle}. Nordic Spirit uses that name on the ${dots} ${product.portion} version.`,
      `These are tobacco-free nicotine pouches. The dot count is how Nordic Spirit shows strength, and it matches the ${mg} figure on this product.`,
    ],
  ];
  return blocks[variant % blocks.length].join(" ");
}

function pabloBody(product, variant) {
  const name = `Pablo ${product.flavourTitle}`;
  const mg = mgPhrase(product.mg);
  const blocks = [
    [
      `${name} is a slim Pablo nicotine pouch at ${mg} per pouch. The can contains ${product.pouches} slim pouches.`,
      `Pablo lists this flavour as ${product.flavour}. The format on the product record is slim. The strength figure for this can is ${product.mg}mg, written here as ${MG_WORDS[product.mg]} milligrams so it is not confused with the other ${product.flavourTitle} strengths.`,
      `A slim pouch is the format used across this Pablo listing. It is tobacco-free, a nicotine portion with no tobacco leaf.`,
      `${name} is one strength in that flavour, not a description of every Pablo can. Other Pablo strengths of the same flavour name, where they exist, are separate listings with their own milligram figure.`,
    ],
    [
      `The slim can of ${name} holds ${product.pouches} pouches, and every pouch is ${mg}.`,
      `Flavour name: ${product.flavourTitle}. Format: slim. Nicotine: ${product.mg}mg. Those three facts are what separate this can from the other Pablo flavours and from other strengths that share part of the name.`,
      `Pablo pouches are tobacco-free nicotine portions. This page is only the ${MG_WORDS[product.mg]}-milligram ${product.flavourTitle} slim pouch.`,
      `If you are comparing Pablo strengths, use the milligram number. ${name} is ${mg}, in a slim format, with ${product.pouches} pouches in the can.`,
    ],
  ];
  return blocks[variant % blocks.length].join(" ");
}

function nicNacBody(product, variant) {
  const name = `Nic Nac ${product.flavourTitle}`;
  const blocks = [
    [
      `${name} is a nicotine lozenge, not a pouch. Each lozenge is ${mgPhrase(3)}, and the tin holds ${product.pouches}.`,
      `The flavour name is ${product.flavour}. That is the flavour of this tin. Nic Nac sells these as lozenges for adult nicotine users, and this listing is the ${product.flavourTitle} one at three milligrams.`,
      `On the product record the strength is 3mg and the count per tin is ${product.pouches}. There is no dot mark and no slim or mini pouch format, because this product is a lozenge.`,
      `The lozenge contains nicotine. It is not a tobacco pouch and it is not one of the Nordic Spirit or Pablo cans.`,
    ],
    [
      `Choose ${name} when you want the ${product.flavour} Nic Nac lozenge at three milligrams. The tin count on file is ${product.pouches}.`,
      `Nic Nac sells this one as a lozenge. The flavour is ${product.flavourTitle}, the strength is 3mg, and the tin holds ${product.pouches} lozenges.`,
      `Blood orange, grapefruit, lemon, peppermint and spearmint are separate Nic Nac listings. This page is only ${product.flavourTitle}.`,
      `Each lozenge contains nicotine. The format is a lozenge, three milligrams, ${product.pouches} per tin.`,
    ],
  ];
  return blocks[variant % blocks.length].join(" ");
}

function faq(product, variant) {
  const name =
    product.brand === "NORDIC SPIRIT"
      ? `Nordic Spirit ${product.flavourTitle}${product.mini ? " mini" : ""} ${dotPhrase(product.dots)}`
      : product.brand === "PABLO"
        ? `Pablo ${product.flavourTitle}`
        : `Nic Nac ${product.flavourTitle}`;
  const sets = [
    [
      `What strength is ${name}?\n${product.kind === "lozenge" ? "Each lozenge" : "Each pouch"} is ${product.mg}mg (${MG_WORDS[product.mg]} milligrams).`,
      `How many are in the ${product.kind === "lozenge" ? "tin" : "can"}?\nThe count on file is ${product.pouches}.`,
      `Who can buy ${name}?\nAdults aged 18 and over only, because it contains nicotine.`,
    ],
    [
      `Is ${name} a mini, a slim pouch, or a lozenge?\n${product.kind === "lozenge" ? "It is a lozenge, not a pouch." : product.format === "slim" ? "It is a slim pouch." : product.mini ? "It is the mini pouch." : "It is the standard Nordic Spirit portion, marked with " + dotPhrase(product.dots) + "."}`,
      `What flavour is printed on ${name}?\n${product.flavourTitle}.`,
      `Is ${name} for under-18s?\nNo. It contains nicotine and is for adults aged 18 and over only.`,
    ],
    [
      `Which nicotine figure belongs to ${name}?\n${mgPhrase(product.mg)}.`,
      product.brand === "NORDIC SPIRIT"
        ? `Is ${name} moist or dry?\nIt is the ${product.portion} portion.`
        : `What format is ${name}?\n${product.kind === "lozenge" ? "Lozenge." : "Slim pouch."}`,
      `What is the age limit for ${name}?\n18 and over. It contains nicotine.`,
    ],
  ];
  return sets[variant % sets.length].join("\n\n");
}

function buildDescription(product) {
  const variant = hash(product.slug);
  const body =
    product.brand === "NORDIC SPIRIT"
      ? nordicBody(product, variant)
      : product.brand === "PABLO"
        ? pabloBody(product, variant)
        : nicNacBody(product, variant);
  const narrative = `${body}\n\n${WARNING}`;
  return `${narrative}\n\nFAQ\n${faq(product, variant + 1)}`;
}

function narrativeWordCount(description) {
  const narrative = description.split(/\nFAQ\n/)[0];
  return words(narrative).length;
}

function templateKey(description) {
  return description
    .split(/\nFAQ\n/)[0]
    .replace(WARNING, "")
    .replace(/\d+(\.\d+)?/g, "#")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const COPY = new Map(
  PRODUCTS.map((product) => {
    const description = buildDescription(product);
    const seoDescription = description.split(/\nFAQ\n/)[0].replace(/\s+/g, " ").trim().slice(0, 160);
    return [product.slug, { brand: product.brand, description, seoDescription }];
  })
);

async function ensureTemplatedDescriptions(connection) {
  if (!connection || !connection.db) {
    throw new Error("MongoDB is not connected");
  }
  const products = connection.db.collection("products");
  let updated = 0;
  let skipped = 0;
  let missing = 0;

  for (const [slug, copy] of COPY) {
    const existing = await products.findOne(
      { slug },
      { projection: { _id: 1, brand: 1, description: 1 } }
    );
    if (!existing) {
      missing += 1;
      continue;
    }
    if (!new RegExp(`^${copy.brand}$`, "i").test(String(existing.brand || ""))) {
      skipped += 1;
      continue;
    }
    if (existing.description === copy.description) {
      skipped += 1;
      continue;
    }
    await products.updateOne(
      { _id: existing._id, slug },
      { $set: { description: copy.description, seoDescription: copy.seoDescription, updatedAt: new Date() } }
    );
    updated += 1;
  }

  return { updated, skipped, missing, targets: COPY.size };
}

module.exports = {
  PRODUCTS,
  COPY,
  WARNING,
  narrativeWordCount,
  templateKey,
  ensureTemplatedDescriptions,
};
