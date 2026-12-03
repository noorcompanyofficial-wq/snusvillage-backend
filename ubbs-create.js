// One-off: create the full Übbs range on snusvillage.com (24 lines,
// 14 flavours, from Hai's confirmed received-stock SKU sheet, 1 Dec 2026),
// all at £5.00, as a new UBBS category. Idempotent: skips existing slugs.
// Results emailed to snusvillage@gmail.com.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

// [flavour, mg] — the exact 24 received lines
const RANGE = [
  ["MENTHOL", 6], ["MENTHOL", 11], ["MENTHOL", 14],
  ["PEPPERMINT", 6], ["PEPPERMINT", 11], ["PEPPERMINT", 20],
  ["WATERMELON", 6], ["WATERMELON", 11], ["WATERMELON", 14],
  ["COLA ICE", 6], ["COLA ICE", 11],
  ["SALTED CARAMEL", 6], ["SALTED CARAMEL", 11],
  ["SPEARMINT", 6], ["SPEARMINT", 11],
  ["BERRY", 6], ["BERRY", 11],
  ["CHERRY", 11],
  ["ZEST ICE", 11],
  ["COFFEE", 4],
  ["SPICY CHERRY", 6],
  ["ICE COLD", 6],
  ["MANGO", 6],
  ["PEACH PASSION", 4],
];

const STRENGTH_BY_MG = { 4: "LOW", 6: "MEDIUM", 11: "STRONG", 14: "X-STRONG", 20: "EXTREME" };
const LADDER = { 4: "Mild", 6: "Regular", 11: "Strong", 14: "Max", 20: "Intense" };

function titleCase(s) {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildDoc([flavour, mg]) {
  const name = `UBBS - ${flavour} ${mg}MG`;
  const slug = `ubbs-${flavour.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${mg}mg`;
  const description =
    `Übbs ${titleCase(flavour)} nicotine pouches — ${mg}mg (${LADDER[mg]}) tobacco-free slim pouches, 20 per can. Designed in Sweden and made to pharmaceutical standards, Übbs pouches deliver a clean, steady nicotine experience with a fresh ${titleCase(flavour)} flavour and a comfortable slim fit under the lip.\r\n\r\n` +
    `Every can £5 at Snus Village, with mix & match bundle savings across the whole store.\r\n\r\n` +
    `This product contains nicotine, which is addictive. For adults 18+ only.`;
  const now = new Date();
  return {
    name,
    slug,
    description,
    strength: STRENGTH_BY_MG[mg],
    nicotine: String(mg),
    pouchesPerCan: 20,
    format: "Slim",
    price: 5,
    discountPrice: 0,
    images: [],
    brand: "UBBS",
    flavour,
    category: "UBBS",
    sku: `UB-${flavour.replace(/[^A-Z0-9]/g, "")}-${mg}MG`,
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

  const before = await products.countDocuments({ brand: { $regex: "^ubbs", $options: "i" } });
  log("ubbs count before:", before);

  const docs = RANGE.map(buildDoc);
  let created = 0, skipped = 0;
  for (const doc of docs) {
    const exists = await products.findOne({ slug: doc.slug }, { projection: { _id: 1 } });
    if (exists) { skipped++; log("skip (exists):", doc.slug); continue; }
    await products.insertOne(doc);
    created++;
    log("created:", doc.slug);
  }

  const after = await products.countDocuments({ brand: { $regex: "^ubbs", $options: "i" } });
  log("created:", created, "| skipped:", skipped, "| ubbs count after:", after);

  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "UBBS create result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
