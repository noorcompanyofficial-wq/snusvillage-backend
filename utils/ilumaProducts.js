// Idempotent Iluma catalogue. Inserts the Fasoul Q1 Pro only when its slug
// is missing. Existing products are never updated, so price and stock stay
// as they are. The £49.99 price is not the £5 can price, so mix-and-match
// and the 100-can delivery count leave it out.
const WARNING = "18+ only. This product contains nicotine, which is addictive.";

const PRODUCT = {
  name: "Fasoul Q1 Pro",
  slug: "fasoul-q1-pro-black",
  brand: "ILUMA",
  category: "ILUMA",
  kind: "device",
  price: 49.99,
  // Schema requires a pouch strength. The shop and product page hide it
  // for kind "device", and the card is left out of the strength filters.
  strength: "MEDIUM",
  nicotine: "",
  pouchesPerCan: 0,
  images: ["/images/products/iluma/fasoul-q1-pro-black.jpg?v=1"],
  specs: [
    { label: "Product", value: "Fasoul Q1 Pro" },
    { label: "Colour", value: "Black" },
    { label: "Compatible sticks", value: "IQOS TEREA and SENTIA" },
    { label: "Battery", value: "1800mAh, built in" },
    { label: "Sticks per charge", value: "Up to 20" },
    { label: "Charging", value: "USB-C, 5V/2A, about 90 minutes" },
    { label: "Heating", value: "3D wrap-around, 220–330°C" },
    { label: "Regular mode", value: "16 puffs, 245 seconds" },
    { label: "Eco mode", value: "12 puffs, 200 seconds" },
    { label: "Preheat", value: "25 seconds" },
    { label: "Display", value: "Full-info screen: battery, puff count and mode" },
    { label: "Vibration", value: "Power on, preheat finished, and when puffs or time are running low" },
    { label: "Child lock", value: "Press the button five times to unlock" },
    { label: "Size", value: "52.5 × 68.6 × 27.5 mm" },
    { label: "Weight", value: "82.69 g" },
  ],
};

function fold(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildDoc() {
  const now = new Date();
  const description = [
    "Fasoul Q1 Pro, in Black, is a heated-tobacco device for IQOS Iluma sticks: TEREA and SENTIA.",
    "It is not made, authorised or endorsed by Philip Morris.",
    "A full-info screen shows battery life, puff count and the current mode.",
    "Regular mode is 16 puffs over 245 seconds. Eco mode is 12 puffs over 200 seconds. Triple-click the button to switch mode.",
    "Preheating takes 25 seconds. Insert a stick to start, or hold the button for 2 seconds. Remove the stick, or hold the button for 2 seconds, to stop.",
    "The built-in 1800mAh battery runs up to 20 sticks from a full charge. Charging is USB-C at 5V/2A and takes about 90 minutes.",
    "Heating is 3D wrap-around, between 220°C and 330°C.",
    "The device vibrates when it powers on, when preheating finishes, and when the remaining puffs or time are running low.",
    "A child lock unlocks by pressing the button five times.",
    "It measures 52.5 × 68.6 × 27.5 mm and weighs 82.69 g.",
    WARNING,
  ].join(" ");
  return {
    name: PRODUCT.name,
    slug: PRODUCT.slug,
    description,
    strength: PRODUCT.strength,
    nicotine: PRODUCT.nicotine,
    pouchesPerCan: PRODUCT.pouchesPerCan,
    price: PRODUCT.price,
    discountPrice: 0,
    images: PRODUCT.images,
    brand: PRODUCT.brand,
    flavour: "Black",
    category: PRODUCT.category,
    format: "",
    sku: "ILUMA-Q1-PRO-BLACK",
    barcode: "",
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: 10,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    kind: PRODUCT.kind,
    specs: PRODUCT.specs,
    seoTitle: "Fasoul Q1 Pro Black | Iluma | Snus Village",
    seoDescription: "Fasoul Q1 Pro in Black, £49.99. A heated device for IQOS TEREA and SENTIA sticks. 18+ only.",
    createdAt: now,
    updatedAt: now,
    __v: 0,
  };
}

async function ensureIlumaProducts(connection) {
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
  const before = await products.countDocuments({ brand: { $regex: "^iluma$", $options: "i" } });
  const doc = buildDoc();
  const existing = await products.findOne(
    { $or: [{ slug: doc.slug }, { name: doc.name, brand: { $regex: "^iluma$", $options: "i" } }] },
    { projection: { _id: 1, slug: 1, brand: 1, stock: 1, price: 1 } }
  );
  let created = 0;
  let skipped = 0;
  if (existing) {
    skipped = 1;
    log("skip (already present, left untouched):", existing.slug, "£" + existing.price, "stock", existing.stock);
  } else {
    try {
      await products.insertOne(doc);
      created = 1;
      log("created:", doc.slug, "£" + doc.price, doc.images[0]);
    } catch (err) {
      if (!err || err.code !== 11000) throw err;
      skipped = 1;
      log("skip (slug already used, left untouched):", doc.slug);
    }
  }
  const after = await products.countDocuments({ brand: { $regex: "^iluma$", $options: "i" } });
  log("created:", created, "| skipped:", skipped, "| iluma count after:", after);
  return { created, skipped, before, after, lines, price: doc.price, name: fold(doc.name) };
}

module.exports = { ensureIlumaProducts };
