// One-off: give every CUBA product that has an official Nicotobacco Factory
// product photo its real image on snusvillage.com.
// - Images are the official renders from the "CUBA UK Files" Drive folder
//   Hai shared on 3 Dec 2026, committed to the repo at
//   public/images/products/cuba/<slug>.png|jpg
// - Only products with EMPTY images are touched. Products that already
//   have an image (CUBA BLACK - APPLE JUICE, CUBA BLACK - GRAPE, which
//   carry Cloudinary photos) are skipped and reported.
// - Before changing anything, the current images of every CUBA product
//   are backed up into products_images_backup_2026_12_03_cuba_missing11.
// - Idempotent: a second run changes nothing.
// Run as a Render Job, same as cuba-create.js. Results emailed to admin
// by the job wrapper pattern used before (console log below).
require("dotenv").config();
const mongoose = require("mongoose");

// slug -> site image path (filled from mapping.json, 45 entries)
const MAP = require("./cuba-images-missing-map.json");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");
  const backup = db.collection("products_images_backup_2026_12_03_cuba_missing11");

  const cuba = await products
    .find({ brand: { $regex: "^cuba", $options: "i" } })
    .project({ name: 1, slug: 1, images: 1 })
    .toArray();
  console.log("cuba products found:", cuba.length);

  if ((await backup.countDocuments()) === 0 && cuba.length) {
    await backup.insertMany(
      cuba.map((p) => ({
        productId: p._id,
        name: p.name,
        slug: p.slug,
        images: p.images || [],
        backedUpAt: new Date(),
      }))
    );
    console.log("BACKUP — saved", cuba.length, "image states");
  } else {
    console.log("BACKUP — already exists, left as is");
  }

  let updated = 0, alreadyHad = 0, noPhoto = 0;
  for (const p of cuba) {
    const target = MAP[p.slug];
    if (!target) { noPhoto++; console.log("no official photo:", p.slug); continue; }
    if (p.images && p.images.length) {
      alreadyHad++;
      console.log("skip (already has image):", p.slug, "->", p.images[0]);
      continue;
    }
    await products.updateOne(
      { _id: p._id },
      { $set: { images: [target], updatedAt: new Date() } }
    );
    updated++;
    console.log("set image:", p.slug, "->", target);
  }

  const withImages = await products.countDocuments({
    brand: { $regex: "^cuba", $options: "i" },
    images: { $exists: true, $ne: [] },
  });
  console.log(
    "RESULT — updated:", updated,
    "| already had image:", alreadyHad,
    "| no official photo available:", noPhoto,
    "| cuba products with images now:", withImages, "/", cuba.length
  );
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
