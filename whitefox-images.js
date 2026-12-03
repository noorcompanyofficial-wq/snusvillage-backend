// One-off: attach the official GN Tobacco White Fox Traditional renders
// (uploaded to public/images/products/white-fox/) to the 3 products
// created by whitefox-create.js (Spearmint, Full Charge, Black
// Edition). Main image first (straight front view), then the other
// views as gallery images. The map covers ONLY the new slugs, so the
// 12 existing White Fox products are never touched.
// - Only products with EMPTY images are touched; anything that already
//   has an image is skipped and reported.
// - Before changing anything, the current images of every WHITE FOX
//   product are backed up into
//   products_images_backup_2026_12_03_whitefox_new.
// - Idempotent: a second run changes nothing.
// Run as a Render Job, same as cuba-images.js, AFTER the images have
// been uploaded to the repo. Results emailed to snusvillage@gmail.com.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

// slug -> ordered site image paths (from hit-images-map.json)
const MAP = require("./whitefox-images-map.json");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");
  const backup = db.collection("products_images_backup_2026_12_03_whitefox_new");

  const hit = await products
    .find({ brand: "WHITE FOX" })
    .project({ name: 1, slug: 1, images: 1 })
    .toArray();
  log("white fox products found:", hit.length);

  if ((await backup.countDocuments()) === 0 && hit.length) {
    await backup.insertMany(
      hit.map((p) => ({
        productId: p._id,
        name: p.name,
        slug: p.slug,
        images: p.images || [],
        backedUpAt: new Date(),
      }))
    );
    log("BACKUP — saved", hit.length, "image states");
  } else {
    log("BACKUP — already exists, left as is");
  }

  let updated = 0, alreadyHad = 0, noPhoto = 0;
  for (const p of hit) {
    const target = MAP[p.slug];
    if (!target) { noPhoto++; log("no official photo:", p.slug); continue; }
    if (p.images && p.images.length) {
      alreadyHad++;
      log("skip (already has image):", p.slug, "->", p.images[0]);
      continue;
    }
    await products.updateOne(
      { _id: p._id },
      { $set: { images: target, updatedAt: new Date() } }
    );
    updated++;
    log("set images:", p.slug, "->", target.join(", "));
  }

  const withImages = await products.countDocuments({
    brand: "WHITE FOX",
    images: { $exists: true, $ne: [] },
  });
  log(
    "RESULT — updated:", updated,
    "| already had image:", alreadyHad,
    "| no official photo available:", noPhoto,
    "| white fox products with images now:", withImages, "/", hit.length
  );
  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "White Fox new products images attach result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
