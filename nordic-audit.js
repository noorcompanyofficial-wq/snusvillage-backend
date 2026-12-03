// One-off audit: dump the shape of existing Nordic Spirit products so new
// ones can be created in exactly the same shape. Results emailed to admin.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");

  const nordic = await products
    .find({ brand: { $regex: "^nordic", $options: "i" } })
    .project({ slug: 1 })
    .sort({ slug: 1 })
    .toArray();
  log("existing nordic count:", nordic.length);
  log("existing slugs:", nordic.map((p) => p.slug).join(", "));

  for (const slug of ["nordic-spirit-mint-2-dot", "nordic-spirit-frosty-berry-4-dot"]) {
    const doc = await products.findOne({ slug });
    if (!doc) { log(slug, "NOT FOUND"); continue; }
    const copy = { ...doc };
    delete copy._id;
    log("=== " + slug + " ===");
    log(JSON.stringify(copy, null, 1).slice(0, 2500));
  }

  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "Nordic audit result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
