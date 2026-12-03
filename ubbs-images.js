// One-off: attach the official Übbs packshots (uploaded to
// public/images/products/ubbs/) to the 24 Übbs products created earlier
// today. Idempotent: sets the images array for each slug. Results
// emailed to snusvillage@gmail.com.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

const SLUGS = [
  "ubbs-menthol-6mg", "ubbs-menthol-11mg", "ubbs-menthol-14mg",
  "ubbs-peppermint-6mg", "ubbs-peppermint-11mg", "ubbs-peppermint-20mg",
  "ubbs-watermelon-6mg", "ubbs-watermelon-11mg", "ubbs-watermelon-14mg",
  "ubbs-cola-ice-6mg", "ubbs-cola-ice-11mg",
  "ubbs-salted-caramel-6mg", "ubbs-salted-caramel-11mg",
  "ubbs-spearmint-6mg", "ubbs-spearmint-11mg",
  "ubbs-berry-6mg", "ubbs-berry-11mg",
  "ubbs-cherry-11mg",
  "ubbs-zest-ice-11mg",
  "ubbs-coffee-4mg",
  "ubbs-spicy-cherry-6mg",
  "ubbs-ice-cold-6mg",
  "ubbs-mango-6mg",
  "ubbs-peach-passion-4mg",
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");

  let updated = 0, missing = 0;
  for (const slug of SLUGS) {
    const path = `/images/products/ubbs/${slug}.webp`;
    const res = await products.updateOne(
      { slug },
      { $set: { images: [path], updatedAt: new Date() } }
    );
    if (res.matchedCount === 0) { missing++; log("MISSING product:", slug); continue; }
    updated++;
    log("photo set:", slug, "->", path);
  }
  log("updated:", updated, "| missing:", missing, "| total:", SLUGS.length);

  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "UBBS images attach result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
