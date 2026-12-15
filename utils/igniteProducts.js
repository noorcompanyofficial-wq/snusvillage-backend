// Ignite disposable vapes. Prices live here so they can be changed in one
// place. These are not £5 pouch cans: mix-and-match ignores kind "vape".
// P45 has two confirmed flavours. P15 has none yet. Puff count and nicotine
// strength are not stored, because neither is in the catalogue.
// Photos are placeholders until real packshots exist.
const WARNING = "This product contains nicotine, which is addictive. For adults aged 18 and over only.";

const PRODUCTS = [
  { code: "P15", price: 5.99 },
  { code: "P45", price: 7.99, flavour: "Cherry Ice" },
  { code: "P45", price: 7.99, flavour: "Lemon Lime" },
];

// The unflavoured P45 listing is replaced by the two flavour variants.
const RETIRED_SLUGS = ["ignite-p45"];

function slugPart(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function slugFor(item) {
  const base = `ignite-${item.code.toLowerCase()}`;
  return item.flavour ? `${base}-${slugPart(item.flavour)}` : base;
}

function isIgniteBrand(value) {
  return /^ignite$/i.test(String(value || "").trim());
}

function modelCode(product) {
  const match = String(product?.name || "").match(/\b(P\d+)\b/i);
  return match ? match[1].toUpperCase() : "";
}

function flavourOptionsFor(product, siblings) {
  if (!isIgniteBrand(product?.brand)) return [];
  if (String(product?.kind || "").toLowerCase() !== "vape") return [];
  const model = modelCode(product);
  if (!model) return [];
  const options = (siblings || [])
    .filter((item) => isIgniteBrand(item.brand) && modelCode(item) === model && String(item.flavour || "").trim())
    .map((item) => ({
      slug: item.slug,
      flavour: String(item.flavour).trim(),
      stock: Number(item.stock || 0),
      current: String(item.slug) === String(product.slug),
    }))
    .sort((a, b) => a.flavour.localeCompare(b.flavour));
  return options.length > 1 ? options : [];
}

function buildDoc(item) {
  const now = new Date();
  const name = item.flavour ? `Ignite ${item.code} ${item.flavour}` : `Ignite ${item.code}`;
  const description = item.flavour
    ? `${name} is a disposable vape. Puff count and nicotine strength are not listed for this product yet.\n\n${WARNING}`
    : `${name} is a disposable vape. Flavour, puff count and nicotine strength are not listed for this product yet.\n\n${WARNING}`;
  return {
    name,
    slug: slugFor(item),
    description,
    // The product schema expects a pouch strength. Kind "vape" hides that
    // field on the shop and product page, so this value is not shown.
    strength: "MEDIUM",
    nicotine: "",
    pouchesPerCan: 0,
    price: item.price,
    discountPrice: 0,
    images: [`/images/products/ignite/ignite-${item.code.toLowerCase()}.png`],
    brand: "IGNITE",
    flavour: item.flavour || "",
    category: "vapes",
    format: "",
    kind: "vape",
    sku: item.flavour ? `IGNITE-${item.code}-${slugPart(item.flavour).toUpperCase()}` : `IGNITE-${item.code}`,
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
    seoDescription: item.flavour
      ? `${name} disposable vape at Snus Village. For adults 18 and over only.`
      : `${name} disposable vape at Snus Village. Flavour is not listed yet. For adults 18 and over only.`,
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
  const retired = await products.updateMany(
    { slug: { $in: RETIRED_SLUGS }, brand: { $regex: "^ignite$", $options: "i" } },
    { $set: { isActive: false, updatedAt: new Date() } }
  );
  const after = await products.countDocuments({
    brand: { $regex: "^ignite$", $options: "i" },
    isActive: { $ne: false },
  });
  return {
    created,
    updated,
    skipped,
    retired: retired.modifiedCount || 0,
    after,
    prices: PRODUCTS.map((item) => ({ code: item.code, flavour: item.flavour || "", price: item.price })),
  };
}

module.exports = { ensureIgniteProducts, PRODUCTS, flavourOptionsFor };
