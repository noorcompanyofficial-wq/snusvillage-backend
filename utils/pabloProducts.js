// Idempotent Pablo catalogue. Inserts missing slugs only.
// Existing products are never updated, so stock, price and copy stay as they are.
// Other brands are never written.
const { STANDARD_CAN_PRICE } = require("./mixAndMatch");

const WARNING = "18+ only. This product contains nicotine which is a highly addictive substance.";

// [name, slug, flavour, mg, strength]
const RANGE = [
  ["PABLO SILVER - COLD MINT", "pablo-silver-cold-mint", "Silver Cold Mint", "10.15", "MEDIUM"],
  ["PABLO SILVER - PEAR", "pablo-silver-pear", "Silver Pear", "10.15", "MEDIUM"],
  ["PABLO SILVER - PINEAPPLE", "pablo-silver-pineapple", "Silver Pineapple", "10.15", "MEDIUM"],
  ["PABLO SILVER - KIWI", "pablo-silver-kiwi", "Silver Kiwi", "10.15", "MEDIUM"],
  ["PABLO SILVER - BLUE RASPBERRY", "pablo-silver-blue-raspberry", "Silver Blue Raspberry", "10.15", "MEDIUM"],
  ["PABLO SILVER - BLUEBERRY PEACH ICE", "pablo-silver-blueberry-peach-ice", "Silver Blueberry Peach Ice", "10.15", "MEDIUM"],
  ["PABLO SILVER - GRAPE ICE", "pablo-silver-grape-ice", "Silver Grape Ice", "10.15", "MEDIUM"],
  ["PABLO SILVER - PEPPERMINT", "pablo-silver-peppermint", "Silver Peppermint", "10.15", "MEDIUM"],
  ["PABLO SILVER - SPEARMINT", "pablo-silver-spearmint", "Silver Spearmint", "10.15", "MEDIUM"],
  ["PABLO GOLD - FROSTED MINT", "pablo-gold-frosted-mint", "Gold Frosted Mint", "17", "STRONG"],
  ["PABLO GOLD - WHITE MINT", "pablo-gold-white-mint", "Gold White Mint", "17", "STRONG"],
  ["PABLO GOLD - FROSTED ICE", "pablo-gold-frosted-ice", "Gold Frosted Ice", "17", "STRONG"],
  ["PABLO GOLD - GRAPE ICE", "pablo-gold-grape-ice", "Gold Grape Ice", "17", "STRONG"],
  ["PABLO GOLD - PINEAPPLE", "pablo-gold-pineapple", "Gold Pineapple", "17", "STRONG"],
  ["PABLO GOLD - KIWI", "pablo-gold-kiwi", "Gold Kiwi", "17", "STRONG"],
  ["PABLO GOLD - BLUEBERRY PEACH ICE", "pablo-gold-blueberry-peach-ice", "Gold Blueberry Peach Ice", "17", "STRONG"],
  ["PABLO GOLD - PASSION FRUIT", "pablo-gold-passion-fruit", "Gold Passion Fruit", "17", "STRONG"],
  ["PABLO GOLD - BLUE RASPBERRY", "pablo-gold-blue-raspberry", "Gold Blue Raspberry", "17", "STRONG"],
  ["PABLO GOLD - DARK CHERRY", "pablo-gold-dark-cherry", "Gold Dark Cherry", "17", "STRONG"],
  ["PABLO GOLD - COLA", "pablo-gold-cola", "Gold Cola", "17", "STRONG"],
  ["PABLO GOLD - TROPICAL PUNCH", "pablo-gold-tropical-punch", "Gold Tropical Punch", "17", "STRONG"],
  ["PABLO GOLD - PEAR", "pablo-gold-pear", "Gold Pear", "17", "STRONG"],
  ["PABLO GOLD - STRAWBERRY KIWI", "pablo-gold-strawberry-kiwi", "Gold Strawberry Kiwi", "17", "STRONG"],
  ["PABLO - ICE COLD", "pablo-ice-cold", "Ice Cold", "24", "X-STRONG"],
  ["PABLO - X ICE COLD", "pablo-x-ice-cold", "X Ice Cold", "24", "X-STRONG"],
  ["PABLO - RED", "pablo-red", "Red", "24", "X-STRONG"],
  ["PABLO - FROSTED MINT", "pablo-frosted-mint", "Exclusive Frosted Mint", "30", "X-STRONG"],
  ["PABLO - FROSTED ICE", "pablo-frosted-ice", "Exclusive Frosted Ice", "30", "X-STRONG"],
  ["PABLO - GRAPE ICE", "pablo-grape-ice", "Exclusive Grape Ice", "30", "X-STRONG"],
  ["PABLO - BLUE MINT", "pablo-blue-mint", "Exclusive Blue Mint", "30", "X-STRONG"],
  ["PABLO - GREEN MINT", "pablo-green-mint", "Exclusive Green Mint", "30", "X-STRONG"],
  ["PABLO - BLUE RASPBERRY", "pablo-blue-raspberry", "Exclusive Blue Raspberry", "30", "X-STRONG"],
  ["PABLO - KIWI", "pablo-kiwi", "Exclusive Kiwi", "30", "X-STRONG"],
  ["PABLO - MANGO ICE", "pablo-mango-ice", "Exclusive Mango Ice", "30", "X-STRONG"],
  ["PABLO - BANANA ICE", "pablo-banana-ice", "Exclusive Banana Ice", "30", "X-STRONG"],
  ["PABLO - DARK CHERRY", "pablo-dark-cherry", "Exclusive Dark Cherry", "30", "X-STRONG"],
  ["PABLO - BUBBLEGUM", "pablo-bubblegum", "Exclusive Bubblegum", "30", "X-STRONG"],
  ["PABLO - STRAWBERRY CHEESECAKE", "pablo-strawberry-cheesecake", "Exclusive Strawberry Cheesecake", "30", "X-STRONG"],
  ["PABLO - MOCCA", "pablo-mocca", "Exclusive Mocca", "30", "X-STRONG"],
  ["PABLO - CHERRY COLA", "pablo-cherry-cola", "Exclusive Cherry Cola", "30", "X-STRONG"],
  ["PABLO - LEMONADE", "pablo-lemonade", "Exclusive Lemonade", "30", "X-STRONG"],
  ["PABLO - ORANGE", "pablo-orange", "Exclusive Orange", "30", "X-STRONG"],
  ["PABLO - SOUR BLUEBERRIES", "pablo-sour-blueberries", "Exclusive Sour Blueberries", "30", "X-STRONG"],
  ["PABLO - STRAWBERRY LYCHEE", "pablo-strawberry-lychee", "Exclusive Strawberry Lychee", "30", "X-STRONG"],
  ["PABLO - STRAWBERRY WATERMELON", "pablo-strawberry-watermelon", "Exclusive Strawberry Watermelon", "30", "X-STRONG"],
  ["PABLO - BLUEBERRY CRANBERRY CHERRY", "pablo-blueberry-cranberry-cherry", "Exclusive Blueberry Cranberry Cherry", "30", "X-STRONG"],
  ["PABLO - TROPICAL PUNCH", "pablo-tropical-punch", "Exclusive Tropical Punch", "30", "X-STRONG"],
  ["PABLO - PASSION FRUIT", "pablo-passion-fruit", "Exclusive Passion Fruit", "30", "X-STRONG"],
  ["PABLO - CHILL 3MG", "pablo-chill-3mg", "Chill 3mg", "3", "LOW"],
  ["PABLO - CLASSIC 3MG", "pablo-classic-3mg", "Classic 3mg", "3", "LOW"],
  ["PABLO - ORIGINAL 3MG", "pablo-original-3mg", "Original 3mg", "3", "LOW"],
  ["PABLO - SMOOTH 3MG", "pablo-smooth-3mg", "Smooth 3mg", "3", "LOW"],
  ["PABLO - CLASSIC 6MG", "pablo-classic-6mg", "Classic 6mg", "6", "LOW"],
  ["PABLO - CHILL 6MG", "pablo-chill-6mg", "Chill 6mg", "6", "LOW"],
  ["PABLO - ORIGINAL 6MG", "pablo-original-6mg", "Original 6mg", "6", "LOW"],
  ["PABLO - SMOOTH 6MG", "pablo-smooth-6mg", "Smooth 6mg", "6", "LOW"],
  ["PABLO - COLD MINT 9MG", "pablo-cold-mint-9mg", "Cold Mint 9mg", "9", "MEDIUM"],
  ["PABLO - CHILL 9MG", "pablo-chill-9mg", "Chill 9mg", "9", "MEDIUM"],
  ["PABLO - FREEZE 9MG", "pablo-freeze-9mg", "Freeze 9mg", "9", "MEDIUM"],
  ["PABLO - ORIGINAL 9MG", "pablo-original-9mg", "Original 9mg", "9", "MEDIUM"],
  ["PABLO - CLASSIC 9MG", "pablo-classic-9mg", "Classic 9mg", "9", "MEDIUM"],
  ["PABLO - SMOOTH 9MG", "pablo-smooth-9mg", "Smooth 9mg", "9", "MEDIUM"],
  ["PABLO - ORIGINAL ICE COLD 20MG", "pablo-original-ice-cold-20mg", "Original Ice Cold 20mg", "20", "STRONG"],
  ["PABLO - ORIGINAL X-ICE COLD 20MG", "pablo-original-x-ice-cold-20mg", "Original X-Ice Cold 20mg", "20", "STRONG"],
  ["PABLO - ORIGINAL RED 20MG", "pablo-original-red-20mg", "Original Red 20mg", "20", "STRONG"],
  ["PABLO - BLUE RAZZ 24MG", "pablo-blue-razz-24mg", "Blue Razz 24mg", "24", "X-STRONG"],
  ["PABLO - CHERRY COLA 24MG", "pablo-cherry-cola-24mg", "Cherry Cola 24mg", "24", "X-STRONG"],
  ["PABLO - FROSTED ICE 24MG", "pablo-frosted-ice-24mg", "Frosted Ice 24mg", "24", "X-STRONG"],
  ["PABLO - FROSTED MINT 24MG", "pablo-frosted-mint-24mg", "Frosted Mint 24mg", "24", "X-STRONG"],
  ["PABLO - KIWI 24MG", "pablo-kiwi-24mg", "Kiwi 24mg", "24", "X-STRONG"],
  ["PABLO - DOUBLE COLA 24MG", "pablo-double-cola-24mg", "Double Cola 24mg", "24", "X-STRONG"],
  ["PABLO - VANILLA COLA 24MG", "pablo-vanilla-cola-24mg", "Vanilla Cola 24mg", "24", "X-STRONG"],
  ["PABLO - PASSION FRUIT 24MG", "pablo-passion-fruit-24mg", "Passion Fruit 24mg", "24", "X-STRONG"],
  ["PABLO - DOUBLE LEMONADE 24MG", "pablo-double-lemonade-24mg", "Double Lemonade 24mg", "24", "X-STRONG"],
  ["PABLO - GRAPE ICE 24MG", "pablo-grape-ice-24mg", "Grape Ice 24mg", "24", "X-STRONG"],
  ["PABLO - MANGO ICE 24MG", "pablo-mango-ice-24mg", "Mango Ice 24mg", "24", "X-STRONG"],
  ["PABLO - TROPICAL PUNCH 24MG", "pablo-tropical-punch-24mg", "Tropical Punch 24mg", "24", "X-STRONG"],
  ["PABLO - WATERMELON GUM 24MG", "pablo-watermelon-gum-24mg", "Watermelon Gum 24mg", "24", "X-STRONG"],
];

function isPabloBrand(value) {
  return /^pablo$/i.test(String(value || "").trim());
}

function fold(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildDoc([name, slug, flavour, mg, strength]) {
  const now = new Date();
  return {
    name,
    slug,
    description:
      `${name} is a tobacco-free nicotine pouch from PABLO. ${flavour}, ${mg}mg nicotine per pouch. 20 pouches per can. ${WARNING}`,
    strength,
    nicotine: String(mg),
    pouchesPerCan: 20,
    price: STANDARD_CAN_PRICE,
    discountPrice: 0,
    images: [`/images/products/pablo/${slug}.webp`],
    brand: "PABLO",
    flavour,
    category: "PABLO",
    format: "Slim",
    sku: `PB-${slug.replace(/^pablo-/, "").replace(/[^a-z0-9]+/gi, "-").toUpperCase()}`,
    barcode: "",
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: 100,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: `${name} | Snus Village`,
    seoDescription: `${name}. Tobacco-free nicotine pouches, ${mg}mg per pouch. Every can £5. 18+ only.`,
    createdAt: now,
    updatedAt: now,
    __v: 0,
  };
}

async function ensurePabloProducts(connection) {
  if (!connection || !connection.db) {
    throw new Error("MongoDB is not connected");
  }
  const products = connection.db.collection("products");
  const lines = [];
  const log = (...parts) => {
    const line = parts.join(" ");
    lines.push(line);
    console.log(line);
  };

  const before = await products.countDocuments({ brand: { $regex: "^pablo$", $options: "i" } });
  log("pablo count before:", before);
  log("standard can price:", STANDARD_CAN_PRICE);

  const existingPablo = await products
    .find({ brand: { $regex: "^pablo$", $options: "i" } }, { projection: { name: 1, slug: 1 } })
    .toArray();
  const known = new Set();
  existingPablo.forEach((product) => {
    known.add(fold(product.slug));
    known.add(fold(product.name));
  });

  let created = 0;
  let skipped = 0;
  for (const row of RANGE) {
    const doc = buildDoc(row);
    if (known.has(fold(doc.slug)) || known.has(fold(doc.name))) {
      skipped++;
      log("skip (already in the Pablo range):", doc.slug);
      continue;
    }

    const bySlug = await products.findOne({ slug: doc.slug }, { projection: { _id: 1, brand: 1 } });
    if (bySlug) {
      skipped++;
      log("skip (slug already used, left untouched):", doc.slug, "brand", bySlug.brand);
      continue;
    }

    try {
      await products.insertOne(doc);
      created++;
      known.add(fold(doc.slug));
      known.add(fold(doc.name));
      log("created:", doc.slug, doc.nicotine + "mg", "£" + doc.price);
    } catch (err) {
      if (!err || err.code !== 11000) throw err;
      skipped++;
      log("skip (slug already used, left untouched):", doc.slug);
    }
  }

  const after = await products.countDocuments({ brand: { $regex: "^pablo$", $options: "i" } });
  log("created:", created, "| skipped:", skipped, "| pablo count after:", after);
  return { created, skipped, before, after, lines, price: STANDARD_CAN_PRICE };
}

module.exports = { ensurePabloProducts };

