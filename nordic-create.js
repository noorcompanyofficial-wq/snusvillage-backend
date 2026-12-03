// One-off: create the missing Nordic Spirit products so snusvillage.com
// carries the complete Nordic Spirit range (38 cans), all at £5.00.
// Idempotent: skips any slug that already exists. Results emailed to admin.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

// [flavour, dots, mg, formula, mini]
const RANGE = [
  ["CHILLI MELON", 3, 9, "Moist", false],
  ["JALAPENO LIME", 3, 9, "Moist", false],
  ["ICY WATERMELON", 3, 9, "Moist", false],
  ["ICY WATERMELON", 2, 6, "Moist", false],
  ["ICY PEPPERMINT", 6, 17, "Moist", false],
  ["SWEET MINT", 1, 4, "Moist", true],
  ["RASPBERRY", 1, 4, "Moist", true],
  ["ICY STRAWBERRY", 2, 6, "Moist", false],
  ["ICY STRAWBERRY", 3, 9, "Moist", false],
  ["SPEARMINT", 2, 6, "Dry", false],
  ["WATERMELON", 2, 6, "Dry", false],
  ["SWEET MINT", 2, 6, "Dry", false],
  ["RASPBERRY", 3, 9, "Moist", false],
  ["TROPICAL MIX", 2, 6, "Moist", false],
  ["FROSTY MINT", 6, 17, "Moist", false],
  ["ICY PEPPERMINT", 4, 11, "Moist", false],
  ["SPEARMINT", 3, 9, "Dry", false],
  ["SPEARMINT", 4, 11, "Dry", false],
  ["MINT", 4, 11, "Dry", false],
  ["SWEET MINT", 4, 11, "Dry", false],
  ["TROPICAL MIX", 3, 9, "Moist", false],
  ["FROSTY BERRY", 6, 17, "Moist", false],
  ["FROSTY MINT", 4, 11, "Moist", false],
  ["FROSTY BERRY", 3, 9, "Moist", false],
  ["SWEET MINT", 3, 9, "Dry", false],
  ["WATERMELON", 3, 9, "Dry", false],
  ["SPEARMINT", 2, 3, "Dry", true],
];

const STRENGTH_BY_DOTS = { 1: "LOW", 2: "MEDIUM", 3: "STRONG", 4: "X-STRONG", 6: "EXTREME" };

function slugify(flavour, dots, mini) {
  const base = flavour.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `nordic-spirit-${base}${mini ? "-mini" : ""}-${dots}-dot`;
}

function buildDoc([flavour, dots, mg, formula, mini]) {
  const displayFlavour = mini ? `${flavour} MINI` : flavour;
  const name = `NORDIC SPIRIT - ${displayFlavour} ${dots} DOT`;
  const slug = slugify(flavour, dots, mini);
  const description =
    `Nordic Spirit ${mg}mg ${formula} Pouches are designed for adult nicotine users who want a smooth, fresh and satisfying pouch experience. Each pouch has a ${formula.toLowerCase()} texture for quick flavour release and a comfortable fit under the lip, making it easy to use discreetly throughout the day.\r\n\r\n` +
    `With a ${mg}mg nicotine strength, these pouches offer a balanced kick without smoke, vapour or tobacco leaf. Ideal for customers who prefer a fresher, softer pouch with reliable nicotine delivery.\r\n\r\n` +
    `This product contains nicotine, which is addictive. For adults 18+ only.`;
  const now = new Date();
  return {
    name,
    slug,
    description,
    strength: STRENGTH_BY_DOTS[dots],
    nicotine: String(mg),
    pouchesPerCan: 20,
    price: 5,
    discountPrice: 0,
    images: [],
    brand: "NORDIC SPIRIT",
    flavour,
    category: "Nicotine Pouches",
    sku: `NS-${flavour.replace(/[^A-Z0-9]/g, "")}-${mg}MG${mini ? "-MINI" : ""}`,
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

  const before = await products.countDocuments({ brand: { $regex: "^nordic", $options: "i" } });
  log("nordic count before:", before);

  const docs = RANGE.map(buildDoc);
  let created = 0, skipped = 0;
  for (const doc of docs) {
    const exists = await products.findOne({ slug: doc.slug }, { projection: { _id: 1 } });
    if (exists) { skipped++; log("skip (exists):", doc.slug); continue; }
    await products.insertOne(doc);
    created++;
    log("created:", doc.slug);
  }

  const after = await products.countDocuments({ brand: { $regex: "^nordic", $options: "i" } });
  log("created:", created, "| skipped:", skipped, "| nordic count after:", after);

  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "Nordic create result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
