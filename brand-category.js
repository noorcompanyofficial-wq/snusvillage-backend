// One-off: one category per brand. Sets EVERY product's category to its
// own brand (uppercased), so each brand is a single category holding all
// its variety: /shop?category=<BRAND>. Reports brands, counts, and any
// product with no brand. Results emailed to admin.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");

  const all = await products.find({}).project({ slug: 1, brand: 1, category: 1 }).toArray();
  log("total products:", all.length);

  const noBrand = all.filter((p) => !String(p.brand || "").trim());
  log("products with NO brand:", noBrand.length);
  for (const p of noBrand) log("no-brand:", p.slug);

  let updated = 0;
  const counts = {};
  for (const p of all) {
    const brand = String(p.brand || "").trim().toUpperCase();
    if (!brand) continue;
    counts[brand] = (counts[brand] || 0) + 1;
    if (p.category !== brand || p.brand !== brand) {
      await products.updateOne({ _id: p._id }, { $set: { brand, category: brand, updatedAt: new Date() } });
      updated++;
    }
  }
  log("products updated:", updated);
  log("categories now:");
  for (const [b, c] of Object.entries(counts).sort((a, b2) => b2[1] - a[1])) log(" -", b, ":", c);

  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "Brand categories result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
