// Idempotent seed for the Suave range. Products live in MongoDB, the same
// way Nordic Spirit, Übbs and Cuba were added (see nordic-create.js).
//
// After this branch is deployed, run once on the server:
//   node scripts/seed-suave.js
//
// Inserts any missing slug. If a slug already exists, refreshes the Suave
// copy, the standard-can price and the packshot, and leaves stock alone.
// Re-running does not create duplicates. Results are emailed to admin.
require("dotenv").config();
const mongoose = require("mongoose");
const { STANDARD_CAN_PRICE } = require("../utils/mixAndMatch");

const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

const WARNING = "18+ only. This product contains nicotine which is a highly addictive substance.";

// [flavour, strengthWord, dots, mg, storedStrength, blurb]
const RANGE = [
  ["Icy Mint", "Light", 1, 9, "LOW", "A layered, clean mint: peppermint, spearmint and cornmint, lifted by a cool edge of eucalyptus."],
  ["Icy Mint", "Medium", 2, 12, "MEDIUM", "A layered, clean mint: peppermint, spearmint and cornmint, lifted by a cool edge of eucalyptus."],
  ["Icy Mint", "Strong", 3, 14, "STRONG", "A layered, clean mint: peppermint, spearmint and cornmint, lifted by a cool edge of eucalyptus."],
  ["Exotic Berries", "Medium", 2, 12, "MEDIUM", "Blueberry and raspberry together: deep, rounded berry character, rich rather than sweet."],
  ["Golden Peach", "Medium", 2, 12, "MEDIUM", "Ripe peach and mango with a cool, icy finish. Warm, golden and smooth."],
];

const IMAGE_BY_FLAVOUR = {
  "Icy Mint": "/images/products/suave/suave-icy-mint.webp",
  "Exotic Berries": "/images/products/suave/suave-exotic-berries.webp",
  "Golden Peach": "/images/products/suave/suave-golden-peach.webp",
};

function slugify(flavour, word, mg) {
  return `suave-${flavour.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${word.toLowerCase()}-${mg}mg`;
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
    images: [IMAGE_BY_FLAVOUR[flavour]],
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

async function main() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
  await mongoose.connect(process.env.MONGO_URI);
  const products = mongoose.connection.db.collection("products");

  const before = await products.countDocuments({ brand: { $regex: "^suave$", $options: "i" } });
  log("suave count before:", before);
  log("standard can price:", STANDARD_CAN_PRICE);

  let created = 0;
  let updated = 0;
  for (const row of RANGE) {
    const doc = buildDoc(row);
    const existing = await products.findOne({ slug: doc.slug }, { projection: { _id: 1, stock: 1 } });
    if (!existing) {
      await products.insertOne(doc);
      created++;
      log("created:", doc.slug, "£" + doc.price);
      continue;
    }
    const { stock, createdAt, ...refresh } = doc;
    await products.updateOne(
      { _id: existing._id },
      { $set: { ...refresh, updatedAt: new Date() } }
    );
    updated++;
    log("refreshed:", doc.slug, "(stock left at", existing.stock + ")");
  }

  const after = await products.countDocuments({ brand: { $regex: "^suave$", $options: "i" } });
  log("created:", created, "| refreshed:", updated, "| suave count after:", after);

  await mongoose.disconnect();

  try {
    const transporter = require("../config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "Suave create result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
