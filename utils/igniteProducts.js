// Ignite vapes. Prices live here so they can be changed in one place.
// Kits are the device. Pods are refill pods for that kit, sold separately.
// These are not £5 pouch cans: mix-and-match ignores kind "vape".
// Puff count and nicotine strength are not stored.
// Photos are placeholders until real packshots exist.
const WARNING = "This product contains nicotine, which is addictive. For adults aged 18 and over only.";

const KITS = [
  { code: "P15", form: "kit", price: 5.99, flavour: "Cherry / Blue Raspberry Ice", stock: 730, image: "/images/products/ignite/ignite-p15-kit.webp" },
  { code: "P15", form: "kit", price: 5.99, flavour: "Lemon & Lime / Pineapple Ice", stock: 730, image: "/images/products/ignite/ignite-p15-kit.webp" },
  { code: "P45", form: "kit", price: 7.99, flavour: "Cherry Ice", stock: 730, image: "/images/products/ignite/ignite-p45-kit-cherry-ice.webp" },
  { code: "P45", form: "kit", price: 7.99, flavour: "Lemon Lime", stock: 732, image: "/images/products/ignite/ignite-p45-kit.webp" },
];

// Pods are their own products, not options on the kit. P15 pod stock is the
// owner's count so a flavour sells out when that pack count is gone.
const PODS = [
  { code: "P45", form: "pod", price: 4.99, flavour: "Blood Orange", stock: 210 },
  { code: "P45", form: "pod", price: 4.99, flavour: "Cherry Ice", stock: 212, image: "/images/products/ignite/ignite-p45-pods-cherry-ice.webp" },
  { code: "P45", form: "pod", price: 4.99, flavour: "Lemon Lime", stock: 212, image: "/images/products/ignite/ignite-p45-pods-lemon-lime.webp" },
  { code: "P45", form: "pod", price: 4.99, flavour: "Lychee", stock: 92 },
  { code: "P15", form: "pod", price: 3.99, flavour: "Blue Raspberry", stock: 1, image: "/images/products/ignite/ignite-p15-pods-blue-raspberry.webp" },
  { code: "P15", form: "pod", price: 3.99, flavour: "Cherry / Lemon", stock: 2 },
  { code: "P15", form: "pod", price: 3.99, flavour: "Pineapple / Watermelon", stock: 2, image: "/images/products/ignite/ignite-p15-pods-pineapple-watermelon.webp" },
  { code: "P15", form: "pod", price: 3.99, flavour: "Pink Lemonade", stock: 1, image: "/images/products/ignite/ignite-p15-pods-pink-lemonade.webp" },
];

const PRODUCTS = KITS.concat(PODS);

const RETIRED_SLUGS = ["ignite-p15", "ignite-p45", "ignite-p45-cherry-ice", "ignite-p45-lemon-lime"];

function slugPart(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formLabel(form) {
  return form === "pod" ? "Pods" : "Kit";
}

function slugFor(item) {
  const form = item.form === "pod" ? "pods" : "kit";
  return `ignite-${item.code.toLowerCase()}-${form}-${slugPart(item.flavour)}`;
}

const REDIRECTS = {
  "ignite-p15": slugFor(KITS[0]),
  "ignite-p45": slugFor(KITS[2]),
  "ignite-p45-cherry-ice": slugFor(KITS[2]),
  "ignite-p45-lemon-lime": slugFor(KITS[3]),
};

function isIgniteBrand(value) {
  return /^ignite$/i.test(String(value || "").trim());
}

function lineOf(product) {
  if (!isIgniteBrand(product?.brand)) return "";
  if (String(product?.kind || "").toLowerCase() !== "vape") return "";
  const name = String(product?.name || "");
  const model = (name.match(/\b(P\d+)\b/i) || [])[1];
  const form = /\bpods?\b/i.test(name) ? "pod" : /\bkit\b/i.test(name) ? "kit" : "";
  if (!model || !form) return "";
  return `${model.toUpperCase()}:${form}`;
}

function flavourOptionsFor(product, siblings) {
  const line = lineOf(product);
  if (!line) return [];
  const rank = new Map(PRODUCTS.map((item, index) => [slugFor(item), index]));
  const options = (siblings || [])
    .filter((item) => lineOf(item) === line && String(item.flavour || "").trim())
    .map((item) => ({
      slug: item.slug,
      flavour: String(item.flavour).trim(),
      stock: Number(item.stock || 0),
      current: String(item.slug) === String(product.slug),
    }))
    .sort((a, b) => (rank.get(a.slug) ?? 99) - (rank.get(b.slug) ?? 99));
  return options.length > 1 ? options : [];
}

function buildDoc(item) {
  const now = new Date();
  const label = formLabel(item.form);
  const name = `Ignite ${item.code} ${label} ${item.flavour}`;
  const description = item.form === "pod"
    ? `${name} is a pack of refill pods for the Ignite ${item.code} kit. Puff count and nicotine strength are not listed for this product yet.\n\n${WARNING}`
    : `${name} is an Ignite ${item.code} kit. Puff count and nicotine strength are not listed for this product yet.\n\n${WARNING}`;
  const imageCode = item.code.toLowerCase();
  const image = item.image || `/images/products/ignite/ignite-${imageCode}${item.form === "pod" ? "-pods" : ""}.png`;
  return {
    name,
    slug: slugFor(item),
    description,
    // The product schema expects a pouch strength. Kind "vape" hides that
    // field on the shop and product page, and keeps the item out of the
    // £5 can bundles.
    strength: "MEDIUM",
    nicotine: "",
    pouchesPerCan: 0,
    price: item.price,
    discountPrice: 0,
    images: [image],
    brand: "IGNITE",
    flavour: item.flavour,
    category: "vapes",
    format: "",
    kind: "vape",
    sku: `IGNITE-${item.code}-${item.form === "pod" ? "POD" : "KIT"}-${slugPart(item.flavour).toUpperCase()}`,
    barcode: "",
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: Number.isFinite(item.stock) ? item.stock : 10,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: `${name} | Ignite | Snus Village`,
    seoDescription: item.form === "pod"
      ? `${name}. Refill pods for the Ignite ${item.code} kit. For adults 18 and over only.`
      : `${name}. For adults 18 and over only.`,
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
    const currentImage = existing.images && existing.images[0];
    const stillPlaceholder = !currentImage || /\/ignite-p(?:15|45)(?:-pods)?\.png$/.test(currentImage);
    if (!stillPlaceholder && existing.images && existing.images.length) refresh.images = existing.images;
    else refresh.images = doc.images;
    // Opening stock is the owner's count. Replace only the old placeholder
    // of 10, so a later sale is not put back on the shelf at the next restart.
    if (Number(existing.stock) === 10) refresh.stock = doc.stock;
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
    prices: PRODUCTS.map((item) => ({
      code: item.code,
      form: item.form,
      flavour: item.flavour,
      price: item.price,
      stock: Number.isFinite(item.stock) ? item.stock : 10,
    })),
  };
}

module.exports = { ensureIgniteProducts, PRODUCTS, KITS, PODS, flavourOptionsFor, REDIRECTS, slugFor };
