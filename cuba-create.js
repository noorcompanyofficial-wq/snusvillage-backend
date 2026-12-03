// One-off: create the missing Cuba products so snusvillage.com carries the
// complete core Cuba range by Nicotobacco: White (10.4mg, 23 flavours),
// Black (43mg, same 23 flavours), Ninja (15.6mg, 10 flavours) = 56 cans,
// all at £5.00. Idempotent: skips existing slugs. Results emailed to admin.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

const WHITE_BLACK_FLAVOURS = [
  "APPLE JUICE", "BANANA HIT", "BLACKBERRY", "BLACKCURRANT", "BLUEBERRY",
  "CHERRY", "COLD DRY", "COLD MINT", "DOUBLE FRESH", "FOREST BERRIES",
  "FREEZE MINT", "GRAPE", "ICE CHERRY", "ICE COOL", "ICE SPEARMINT",
  "LOLLIPOP", "MANGO", "PEACH", "PEPPERMINT", "PINEAPPLE",
  "RASPBERRY", "TROPICAL FRUIT", "WATERMELON",
];
const NINJA_FLAVOURS = [
  "AVALANCHE SUBZERO", "BUBBLEGUM", "COCONUT", "ENERGY", "FROZEN RASPBERRY",
  "ICE COOL", "MINT FRESH", "ORANGE", "RED STORM", "STRAWBERRY",
];

const LINES = [
  { line: "WHITE", mg: "10.4", strength: "MEDIUM", pouches: 20, flavours: WHITE_BLACK_FLAVOURS },
  { line: "BLACK", mg: "43", strength: "EXTREME", pouches: 20, flavours: WHITE_BLACK_FLAVOURS },
  { line: "NINJA", mg: "15.6", strength: "STRONG", pouches: 25, flavours: NINJA_FLAVOURS },
];

function slugify(line, flavour) {
  return `cuba-${line.toLowerCase()}-${flavour.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

function buildDoc(line, flavour) {
  const name = `CUBA ${line.line} - ${flavour}`;
  const description =
    `Cuba ${line.line} nicotine pouches by Nicotobacco. Each slim pouch delivers ${line.mg}mg of nicotine with a smooth, satisfying ${flavour.toLowerCase()} flavour — tobacco-free, smoke-free and easy to use discreetly throughout the day.\r\n\r\n` +
    `${line.pouches} pouches per can. This product contains nicotine, which is addictive. For adults 18+ only.`;
  const now = new Date();
  return {
    name,
    slug: slugify(line.line, flavour),
    description,
    strength: line.strength,
    nicotine: line.mg,
    pouchesPerCan: line.pouches,
    price: 5,
    discountPrice: 0,
    images: [],
    brand: "CUBA",
    flavour,
    category: "Nicotine Pouches",
    sku: `CUBA-${line.line}-${flavour.replace(/[^A-Z0-9]/g, "")}`,
    barcode: "",
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: 100,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: name,
    seoDescription: description,
    createdAt: now,
    updatedAt: now,
    __v: 0,
  };
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");

  const existing = await products
    .find({ brand: { $regex: "^cuba", $options: "i" } })
    .project({ name: 1, slug: 1, brand: 1 })
    .toArray();
  log("cuba count before:", existing.length);
  for (const p of existing) log("existing:", p.name, "| slug:", p.slug, "| brand:", p.brand);

  let created = 0, skipped = 0;
  for (const line of LINES) {
    for (const flavour of line.flavours) {
      const doc = buildDoc(line, flavour);
      const hit = await products.findOne({ slug: doc.slug }, { projection: { _id: 1 } });
      if (hit) { skipped++; log("skip (exists):", doc.slug); continue; }
      // also skip if a product with the same name already exists under another slug
      const byName = await products.findOne({ name: doc.name }, { projection: { _id: 1 } });
      if (byName) { skipped++; log("skip (name exists):", doc.name); continue; }
      await products.insertOne(doc);
      created++;
      log("created:", doc.slug);
    }
  }

  const after = await products.countDocuments({ brand: { $regex: "^cuba", $options: "i" } });
  log("created:", created, "| skipped:", skipped, "| cuba count after:", after);

  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "Cuba create result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
