// Idempotent Suave catalogue. Inserts missing slugs and refreshes copy,
// price and packshot on slugs that already exist. Stock is left alone.
// Other brands are never written.
const { STANDARD_CAN_PRICE } = require("./mixAndMatch");

const WARNING = "18+ only. This product contains nicotine which is a highly addictive substance.";

// [flavour, strengthWord, dots, mg, storedStrength, blurb]
const RANGE = [
  ["Icy Mint", "Light", 1, 9, "LOW", "A layered, clean mint: peppermint, spearmint and cornmint, lifted by a cool edge of eucalyptus."],
  ["Icy Mint", "Medium", 2, 12, "MEDIUM", "A layered, clean mint: peppermint, spearmint and cornmint, lifted by a cool edge of eucalyptus."],
  ["Icy Mint", "Strong", 3, 14, "STRONG", "A layered, clean mint: peppermint, spearmint and cornmint, lifted by a cool edge of eucalyptus."],
  ["Exotic Berries", "Medium", 2, 12, "MEDIUM", "Blueberry and raspberry together: deep, rounded berry character, rich rather than sweet."],
  ["Golden Peach", "Medium", 2, 12, "MEDIUM", "Ripe peach and mango with a cool, icy finish. Warm, golden and smooth."],
];

function slugify(flavour, word, mg) {
  return `suave-${flavour.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${word.toLowerCase()}-${mg}mg`;
}

function isSuaveBrand(value) {
  return /^suave$/i.test(String(value || "").trim());
}

function buildDoc([flavour, word, dots, mg, strength, blurb]) {
  const dotWord = dots === 1 ? "dot" : "dots";
  const name = `SUAVE - ${flavour.toUpperCase()} ${word.toUpperCase()} ${mg}MG`;
  const slug = slugify(flavour, word, mg);
  const description =
    `Suave ${flavour} is a tobacco-free nicotine pouch. ${blurb}\r\n\r\n` +
    `${word} strength, ${dots} ${dotWord}, ${mg}mg nicotine per pouch. 20 pouches per can, 12g net (about 20 x 0.6g). Made in the UK. A Snus Village brand.\r\n\r\n` +
    WARNING;
  const seoDescription = `Suave ${flavour} ${word}, ${mg}mg nicotine pouches. Tobacco-free, made in the UK. A Snus Village brand. 18+ only.`;
  const now = new Date();
  // The shop lists newest cans first inside a brand. Icy Mint is the hero,
  // so it is stamped a minute later than the two companion flavours.
  const createdAt = flavour === "Icy Mint" ? new Date(now.getTime() + 60 * 1000) : now;
  return {
    name,
    slug,
    description,
    strength,
    nicotine: String(mg),
    pouchesPerCan: 20,
    price: STANDARD_CAN_PRICE,
    discountPrice: 0,
    images: [`/images/products/suave/${slug}.webp`],
    brand: "SUAVE",
    flavour,
    category: "SUAVE",
    sku: `SV-${flavour.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}-${mg}MG`,
    barcode: "",
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: 100,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: `Suave ${flavour} ${word} ${mg}mg | Snus Village`,
    seoDescription,
    createdAt,
    updatedAt: now,
    __v: 0,
  };
}

async function refreshExisting(products, existing, doc, log) {
  const { stock, createdAt, ...refresh } = doc;
  await products.updateOne(
    { _id: existing._id, brand: { $regex: "^suave$", $options: "i" } },
    { $set: { ...refresh, updatedAt: new Date() } }
  );
  log("refreshed:", doc.slug, doc.images[0], "(stock left at", existing.stock + ")");
}

async function ensureSuaveProducts(connection) {
  if (!connection || !connection.db) {
    throw new Error("MongoDB is not connected");
  }
  const products = connection.db.collection("products");
  const lines = [];
  const log = (...parts) => {
    const line = parts.join(" ");
    lines.push(line);
    console.log(line);
  };

  const before = await products.countDocuments({ brand: { $regex: "^suave$", $options: "i" } });
  log("suave count before:", before);
  log("standard can price:", STANDARD_CAN_PRICE);

  let created = 0;
  let updated = 0;
  let skipped = 0;
  for (const row of RANGE) {
    const doc = buildDoc(row);
    const existing = await products.findOne(
      { slug: doc.slug },
      { projection: { _id: 1, stock: 1, brand: 1 } }
    );
    if (existing && !isSuaveBrand(existing.brand)) {
      skipped++;
      log("skip (slug belongs to another brand):", doc.slug);
      continue;
    }
    if (!existing) {
      try {
        await products.insertOne(doc);
        created++;
        log("created:", doc.slug, "£" + doc.price, doc.images[0]);
        continue;
      } catch (err) {
        if (!err || err.code !== 11000) throw err;
        const raced = await products.findOne(
          { slug: doc.slug },
          { projection: { _id: 1, stock: 1, brand: 1 } }
        );
        if (!raced || !isSuaveBrand(raced.brand)) {
          skipped++;
          log("skip (slug belongs to another brand):", doc.slug);
          continue;
        }
        await refreshExisting(products, raced, doc, log);
        updated++;
        continue;
      }
    }
    await refreshExisting(products, existing, doc, log);
    updated++;
  }

  const after = await products.countDocuments({ brand: { $regex: "^suave$", $options: "i" } });
  log("created:", created, "| refreshed:", updated, "| skipped:", skipped, "| suave count after:", after);

  return { created, updated, skipped, before, after, lines, price: STANDARD_CAN_PRICE };
}

module.exports = { ensureSuaveProducts, STANDARD_CAN_PRICE };
