// Idempotent Pablo catalogue. Inserts missing slugs only.
// Existing products are never updated, so stock, price and copy stay as they are.
// Other brands are never written.
const { STANDARD_CAN_PRICE } = require("./mixAndMatch");

const WARNING = "18+ only. This product contains nicotine which is a highly addictive substance.";

// Official current cans that the Pablo section was missing.
// Nicotine is mg per pouch, matching the rest of the catalogue.
// Silver and Gold print mg per pouch on the can. Ice Cold is the original
// can: the tin is 30mg/g, which is 24mg in each 0.8g pouch. The white
// Exclusive cans already in the shop are the 50mg/g line (30mg per pouch).
// [name, slug, flavour, mg, strength, blurb]
const RANGE = [
  [
    "PABLO SILVER - COLD MINT",
    "pablo-silver-cold-mint",
    "Cold Mint",
    "10.15",
    "MEDIUM",
    "Pablo Silver Edition Cold Mint. A cool mint flavour, 10.15mg nicotine per pouch.",
  ],
  [
    "PABLO GOLD - FROSTED MINT",
    "pablo-gold-frosted-mint",
    "Frosted Mint",
    "17",
    "STRONG",
    "Pablo Gold Edition Frosted Mint. A frosted mint flavour, 17mg nicotine per pouch.",
  ],
  [
    "PABLO - ICE COLD",
    "pablo-ice-cold",
    "Ice Cold",
    "24",
    "X-STRONG",
    "Pablo Ice Cold, the original Pablo can. An ice-cold mint flavour, 24mg nicotine per pouch (30mg/g).",
  ],
];

function isPabloBrand(value) {
  return /^pablo$/i.test(String(value || "").trim());
}

function fold(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildDoc([name, slug, flavour, mg, strength, blurb]) {
  const now = new Date();
  return {
    name,
    slug,
    description:
      `${name} is a tobacco-free nicotine pouch from PABLO. ${blurb} 20 pouches per can. ${WARNING}`,
    strength,
    nicotine: String(mg),
    pouchesPerCan: 20,
    price: STANDARD_CAN_PRICE,
    discountPrice: 0,
    images: [`/images/products/pablo/${slug}.webp`],
    brand: "PABLO",
    flavour,
    category: "PABLO",
    format: "Slim",
    sku: `PB-${slug.replace(/^pablo-/, "").replace(/[^a-z0-9]+/gi, "-").toUpperCase()}`,
    barcode: "",
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: 100,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: `${name} | Snus Village`,
    seoDescription: `${name}. Tobacco-free nicotine pouches, ${mg}mg per pouch. Every can £5. 18+ only.`,
    createdAt: now,
    updatedAt: now,
    __v: 0,
  };
}

async function ensurePabloProducts(connection) {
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

  const before = await products.countDocuments({ brand: { $regex: "^pablo$", $options: "i" } });
  log("pablo count before:", before);
  log("standard can price:", STANDARD_CAN_PRICE);

  const existingPablo = await products
    .find({ brand: { $regex: "^pablo$", $options: "i" } }, { projection: { name: 1, slug: 1, flavour: 1 } })
    .toArray();
  const known = new Set();
  existingPablo.forEach((product) => {
    known.add(fold(product.slug));
    known.add(fold(product.name));
    known.add(fold(`${product.name} ${product.flavour}`));
  });

  let created = 0;
  let skipped = 0;
  for (const row of RANGE) {
    const doc = buildDoc(row);
    const already =
      known.has(fold(doc.slug)) ||
      known.has(fold(doc.name)) ||
      existingPablo.some((product) => fold(product.slug) === fold(doc.slug));
    if (already) {
      skipped++;
      log("skip (already in the Pablo range):", doc.slug);
      continue;
    }

    const bySlug = await products.findOne({ slug: doc.slug }, { projection: { _id: 1, brand: 1, stock: 1 } });
    if (bySlug) {
      skipped++;
      log("skip (slug already used, left untouched):", doc.slug, "brand", bySlug.brand);
      continue;
    }

    try {
      await products.insertOne(doc);
      created++;
      known.add(fold(doc.slug));
      known.add(fold(doc.name));
      log("created:", doc.slug, doc.nicotine + "mg", "£" + doc.price, doc.images[0]);
    } catch (err) {
      if (!err || err.code !== 11000) throw err;
      skipped++;
      log("skip (slug already used, left untouched):", doc.slug);
    }
  }

  const after = await products.countDocuments({ brand: { $regex: "^pablo$", $options: "i" } });
  log("created:", created, "| skipped:", skipped, "| pablo count after:", after);
  return { created, skipped, before, after, lines, price: STANDARD_CAN_PRICE };
}

module.exports = { ensurePabloProducts };
