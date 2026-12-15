// Ignite disposable vapes. Prices live here so they can be changed in one
// place. These are not £5 pouch cans: mix-and-match ignores kind "vape".
// No flavour, puff count or nicotine strength is stored, because none is
// in the catalogue. Photos are placeholders until real packshots exist.
const WARNING = "This product contains nicotine, which is addictive. For adults aged 18 and over only.";

const PRODUCTS = [
  { code: "P15", price: 5.99 },
  { code: "P45", price: 7.99 },
];

function slugFor(code) {
  return `ignite-${code.toLowerCase()}`;
}

function isIgniteBrand(value) {
  return /^ignite$/i.test(String(value || "").trim());
}

function buildDoc(item) {
  const now = new Date();
  const name = `Ignite ${item.code}`;
  return {
    name,
    slug: slugFor(item.code),
    description:
      `${name} is a disposable vape. Flavour, puff count and nicotine strength are not listed for this product yet.\n\n${WARNING}`,
    // The product schema expects a pouch strength. Kind "vape" hides that
    // field on the shop and product page, so this value is not shown.
    strength: "MEDIUM",
    nicotine: "",
    pouchesPerCan: 0,
    price: item.price,
    discountPrice: 0,
    images: [`/images/products/ignite/${slugFor(item.code)}.png`],
    brand: "IGNITE",
    flavour: "",
    category: "vapes",
    format: "",
    kind: "vape",
    sku: `IGNITE-${item.code}`,
    barcode: "",
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: 10,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: `${name} Disposable Vape | Ignite | Snus Village`,
    seoDescription: `${name} disposable vape at Snus Village. For adults 18 and over only.`,
    createdAt: now,
    updatedAt: now,
    __v: 0,
  };
}

async function ensureIgniteProducts(connection) {
  if (!connection || !connection.db) {
    throw new Error("MongoDB is not connected");
  }
  const products = connection.db.collection("products");
  let created = 0;
  let updated = 0;
  let skipped = 0;
  for (const item of PRODUCTS) {
    const doc = buildDoc(item);
    const existing = await products.findOne(
      { slug: doc.slug },
      { projection: { _id: 1, stock: 1, brand: 1, images: 1 } }
    );
    if (existing && !isIgniteBrand(existing.brand)) {
      skipped += 1;
      continue;
    }
    if (!existing) {
      await products.insertOne(doc);
      created += 1;
      continue;
    }
    const { stock, createdAt, images, ...refresh } = doc;
    if (existing.images && existing.images.length) refresh.images = existing.images;
    await products.updateOne(
      { _id: existing._id, brand: { $regex: "^ignite$", $options: "i" } },
      { $set: { ...refresh, updatedAt: new Date() } }
    );
    updated += 1;
  }
  const after = await products.countDocuments({ brand: { $regex: "^ignite$", $options: "i" } });
  return { created, updated, skipped, after, prices: PRODUCTS.map((item) => ({ code: item.code, price: item.price })) };
}

module.exports = { ensureIgniteProducts, PRODUCTS };
