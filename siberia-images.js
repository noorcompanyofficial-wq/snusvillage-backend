// One-off: attach the official GN Tobacco Siberia renders (uploaded
// to public/images/products/siberia/) to the 8 products created by
// siberia-create.js (All White Mini/Regular/Long/Maxi Portion and the
// -80 Degrees Brown, Brown Tight, Black and Black Slim). Main image
// first (top view for the All White formats; first rotation frame for
// the -80 cans, which have no top view in the pack), then the other
// views as gallery images. The map covers ONLY the new slugs, so the
// 7 existing Siberia products are never touched.
// - Only products with EMPTY images are touched; anything that already
//   has an image is skipped and reported.
// - Before changing anything, the current images of every SIBERIA
//   product are backed up into
//   products_images_backup_2026_12_03_siberia_new.
// - Idempotent: a second run changes nothing.
// Run as a Render Job, same as cuba-images.js, AFTER the images have
// been uploaded to the repo. Results emailed to snusvillage@gmail.com.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

// slug -> ordered site image paths (from hit-images-map.json)
const MAP = require("./siberia-images-map.json");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");
  const backup = db.collection("products_images_backup_2026_12_03_siberia_new");

  const hit = await products
    .find({ brand: "SIBERIA" })
    .project({ name: 1, slug: 1, images: 1 })
    .toArray();
  log("siberia products found:", hit.length);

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
    brand: "SIBERIA",
    images: { $exists: true, $ne: [] },
  });
  log(
    "RESULT — updated:", updated,
    "| already had image:", alreadyHad,
    "| no official photo available:", noPhoto,
    "| siberia products with images now:", withImages, "/", hit.length
  );
  await mongoose.disconnect();

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "Siberia new products images attach result (website)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
