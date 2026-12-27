// Idempotent KI Village catalogue. Inserts missing slugs only.
// Existing products are never updated, so stock, price, copy and images
// stay as they are after the first insert. Other brands are never written.
const { STANDARD_CAN_PRICE } = require("./mixAndMatch");

const WARNING = "18+ only. This product contains nicotine which is a highly addictive substance.";
const BRAND = "KI Village";

// Nine stocked tins. Tokyo Cola 3mg and every 6mg tin are left out.
const RANGE = [
  {
    flavour: "Hokkaido Mint",
    mg: 3,
    strength: "LOW",
    sku: "90030302",
    barcode: "1230000323086",
    stock: 100,
    hero: true,
    description:
      "Hokkaido Mint is the high-menthol flavour in the KI Origin Collection. It tastes like a cooling wave of mint: intensely herbal and brisk, with fresh mint, spearmint and menthol on the aroma, and menthol, fresh mint and a savoury umami note on the palate. A light note of monk fruit softens the brightness.\n\n" +
      "This 3mg tin is chef-crafted in small batches and naturally sweetened with monk fruit. KI Village stocks it in the Origin Collection. Each tin holds 18 pouches and weighs 25g.\n\n" +
      "FAQ\n" +
      "What does KI Hokkaido Mint taste like?\n" +
      "A bracing, herbal mint with the highest menthol of the KI range, eased by a light monk fruit sweetness.\n" +
      "How many pouches are in the tin?\n" +
      "18 pouches. The tin is 25g.\n" +
      "Is this the stronger Hokkaido Mint?\n" +
      "No. This tin is 3mg. The same flavour is also available at 9mg.",
  },
  {
    flavour: "Hokkaido Mint",
    mg: 9,
    strength: "MEDIUM",
    sku: "90030902",
    barcode: "1230000323109",
    stock: 100,
    hero: true,
    description:
      "KI describes Hokkaido Mint as standing on a snow-capped mountain in the middle of summer: an icy burst of premium mint, herbal green freshness underneath, and the highest menthol in the range. Monk fruit adds a subtle sweetness that eases the intensity.\n\n" +
      "The 9mg tin keeps that chef-crafted profile at the higher strength in the Origin Collection. Naturally sweetened with monk fruit, packed as 18 pouches in a 25g tin, and listed on KI Village beside the 3mg version.\n\n" +
      "FAQ\n" +
      "What is in the Hokkaido Mint aroma?\n" +
      "Fresh mint, spearmint and menthol. The taste is menthol, fresh mint and umami.\n" +
      "How strong is this tin?\n" +
      "9mg of nicotine per pouch. KI also makes Hokkaido Mint at 3mg.\n" +
      "What stays the same at 9mg?\n" +
      "The flavour, the monk fruit sweetener, and the 18-pouch, 25g tin.",
  },
  {
    flavour: "Yuzu Mint",
    mg: 3,
    strength: "LOW",
    sku: "90010302",
    barcode: "1230000323000",
    stock: 100,
    description:
      "Yuzu Mint pairs verdant mint with the delicate citrus of yuzu. KI calls it crisp, clean and quietly composed, like lemon-limeade in a sunshower. Aroma notes are fresh mint, lime zest and menthol. The taste runs through citrus zest, fresh mint, umami, yuzu juice and menthol, with a floral lift.\n\n" +
      "The 3mg tin is the lighter Yuzu Mint in the KI Origin Collection on KI Village. Chef-crafted, small batch, naturally sweetened with monk fruit. 18 pouches per tin, 25g.\n\n" +
      "FAQ\n" +
      "What does Yuzu Mint taste like?\n" +
      "Cooling mint lifted by yuzu citrus and a light floral note, with a little umami underneath.\n" +
      "How is it sweetened?\n" +
      "Naturally, with monk fruit.\n" +
      "Which strength is this?\n" +
      "3mg. Yuzu Mint is also sold at 9mg, in the same 18-pouch tin.",
  },
  {
    flavour: "Yuzu Mint",
    mg: 9,
    strength: "MEDIUM",
    sku: "90010902",
    barcode: "1230000323024",
    stock: 100,
    description:
      "Japan's yuzu meets herbaceous mint in this KI flavour: a crisp cooling sensation, citrus zest and juice, and subtle floral undertones. The sell sheet describes it as fresh, refined and uplifting.\n\n" +
      "This is the 9mg Yuzu Mint tin. The chef-crafted recipe and monk fruit sweetener match the 3mg tin, with more nicotine per pouch. 18 pouches, 25g, in the KI Village Origin Collection.\n\n" +
      "FAQ\n" +
      "What are the aroma notes?\n" +
      "Fresh mint, lime zest and menthol.\n" +
      "What does the flavour finish on?\n" +
      "Citrus zest, fresh mint, yuzu juice, menthol and a savoury umami note.\n" +
      "How many pouches, and at what strength?\n" +
      "18 pouches in a 25g tin, at 9mg. A 3mg tin of the same flavour is listed separately.",
  },
  {
    flavour: "Satsuma Citrus",
    mg: 3,
    strength: "LOW",
    sku: "90230302",
    barcode: "1230000323161",
    stock: 100,
    description:
      "Satsuma Citrus is built on the natural sweetness and low acidity of satsuma mandarin. Fragrant peel oils add brightness, and the flavour eases into a soft, honey-kissed finish. The aroma is lime zest and orange juice. Taste notes are satsuma mandarin, honey, orange zest and marmalade.\n\n" +
      "The 3mg tin is chef-crafted and naturally sweetened with monk fruit. KI Village lists it in the Origin Collection. 18 pouches per tin, 25g.\n\n" +
      "FAQ\n" +
      "What does Satsuma Citrus taste like?\n" +
      "Bright satsuma mandarin and peel oils, finishing soft and honeyed, with a marmalade note.\n" +
      "Is the sweetness from sugar?\n" +
      "KI sweetens this flavour naturally with monk fruit.\n" +
      "What strength is this can?\n" +
      "3mg. The same Satsuma Citrus flavour is also available at 9mg.",
  },
  {
    flavour: "Satsuma Citrus",
    mg: 9,
    strength: "MEDIUM",
    sku: "90230902",
    barcode: "1230000323185",
    stock: 100,
    description:
      "KI compares Satsuma Citrus to fresh-squeezed orange juice: sunlit, juicy and honeyed, with mandarin peel oils lifting the fruit and a honeyed finish that lingers. The mandarin is the low-acidity heart of the flavour.\n\n" +
      "This 9mg tin is the stronger Satsuma Citrus in the Origin Collection. Small batch, chef-crafted, naturally sweetened with monk fruit, 18 pouches in a 25g tin, on KI Village.\n\n" +
      "FAQ\n" +
      "Which fruit is this?\n" +
      "Satsuma mandarin, with aromatic peel oils and a honeyed finish.\n" +
      "What is the aroma?\n" +
      "Lime zest and orange juice, with a taste of satsuma, honey, orange zest and marmalade.\n" +
      "How is the 9mg tin packed?\n" +
      "18 pouches, 25g. A 3mg Satsuma Citrus tin uses the same pack size.",
  },
  {
    flavour: "Maple Coffee",
    mg: 3,
    strength: "LOW",
    sku: "90020302",
    barcode: "1230000323048",
    stock: 50,
    description:
      "Maple Coffee brings roasted coffee and mellow maple together, grounded by a savoury whisper of tamari. KI calls it quietly indulgent. The aroma is roasted coffee, notes of chocolate and a hint of maple. Taste notes are dark chocolate, maple syrup, coffee, a hint of cream and hazelnut.\n\n" +
      "The 3mg tin is chef-crafted, small batch, and naturally sweetened with monk fruit. KI Village lists it in the Origin Collection. 18 pouches per tin, 25g.\n\n" +
      "FAQ\n" +
      "What does Maple Coffee taste like?\n" +
      "Roasted coffee and mellow maple, with dark chocolate, a hint of cream and hazelnut, and a savoury tamari note.\n" +
      "How is it sweetened?\n" +
      "Naturally, with monk fruit.\n" +
      "What strength is this?\n" +
      "3mg. Maple Coffee is also available at 9mg, in the same 18-pouch, 25g tin.",
  },
  {
    flavour: "Maple Coffee",
    mg: 9,
    strength: "MEDIUM",
    sku: "90020902",
    barcode: "1230000323062",
    stock: 150,
    description:
      "Deep roasted coffee, velvety maple and a lingering tamari umami are the three notes KI gives Maple Coffee. The aroma is roasted coffee with chocolate and a hint of maple. It is the warm, indulgent flavour in the Origin Collection.\n\n" +
      "This 9mg tin keeps that chef-crafted profile at the higher strength. Naturally sweetened with monk fruit. 18 pouches in a 25g tin, on KI Village next to the 3mg Maple Coffee.\n\n" +
      "FAQ\n" +
      "What are the taste notes?\n" +
      "Dark chocolate, maple syrup, coffee, a hint of cream and hazelnut, with tamari underneath.\n" +
      "Is this the lighter tin?\n" +
      "No. This one is 9mg. The 3mg Maple Coffee is the lighter tin of the same flavour.\n" +
      "How many pouches?\n" +
      "18 per tin. The tin weighs 25g.",
  },
  {
    flavour: "Tokyo Cola",
    mg: 9,
    strength: "MEDIUM",
    sku: "90190902",
    barcode: "1230000323147",
    stock: 200,
    description:
      "KI's Tokyo Cola balances darker cola spice with a citrus lift: cinnamon, clove, nutmeg, coriander and vanilla, brightened by yuzu and citrus peel, then finished with fresh ginger. The brand calls the mood spiced, bright and nostalgic.\n\n" +
      "This is the 9mg Tokyo Cola tin. Chef-crafted, naturally sweetened with monk fruit, 18 pouches, 25g, sold in KI Village.\n\n" +
      "FAQ\n" +
      "What is the aroma?\n" +
      "Cola, cinnamon and vanilla taffy.\n" +
      "What is the taste?\n" +
      "Cola, vanilla, orange zest, ginger and cinnamon spice.\n" +
      "What is in the tin?\n" +
      "18 pouches at 9mg, in a 25g can.",
  },
];

function slugify(flavour, mg) {
  return `ki-${flavour.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${mg}mg`;
}

function isKiVillageBrand(value) {
  return /^ki(\s+village)?$/i.test(String(value || "").trim());
}

function fold(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildDoc(row, now) {
  const slug = slugify(row.flavour, row.mg);
  const createdAt = new Date(now.getTime() + (row.hero ? 60 * 1000 : 0));
  return {
    name: `KI - ${row.flavour.toUpperCase()}`,
    slug,
    description: `${row.description}\n\n${WARNING}`,
    strength: row.strength,
    nicotine: String(row.mg),
    pouchesPerCan: 18,
    price: STANDARD_CAN_PRICE,
    discountPrice: 0,
    images: [`/images/products/ki/${slug}.webp`],
    brand: BRAND,
    flavour: row.flavour,
    category: BRAND,
    format: "",
    sku: row.sku,
    barcode: row.barcode,
    supplier: "Ki Bio Ltd",
    supplierCode: "",
    costPrice: 0,
    stock: row.stock,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: `${row.flavour} Nicotine Pouches | KI | ${row.mg}mg`,
    seoDescription: `KI ${row.flavour} nicotine pouches, ${row.mg}mg. Chef-crafted and naturally sweetened with monk fruit. 18 pouches per tin. KI Village. For adults 18 and over.`,
    createdAt,
    updatedAt: now,
    __v: 0,
  };
}

async function ensureKiProducts(connection) {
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

  const before = await products.countDocuments({
    brand: { $regex: "^ki(\\s+village)?$", $options: "i" },
  });
  log("ki village count before:", before);
  log("standard can price:", STANDARD_CAN_PRICE);

  const existingKi = await products
    .find(
      { brand: { $regex: "^ki(\\s+village)?$", $options: "i" } },
      { projection: { name: 1, slug: 1, nicotine: 1 } }
    )
    .toArray();
  const known = new Set();
  existingKi.forEach((product) => {
    known.add(fold(product.slug));
    known.add(`${fold(product.name)} ${fold(product.nicotine)}`);
  });

  const now = new Date();
  let created = 0;
  let skipped = 0;
  for (const row of RANGE) {
    const doc = buildDoc(row, now);
    if (known.has(fold(doc.slug)) || known.has(`${fold(doc.name)} ${fold(doc.nicotine)}`)) {
      skipped++;
      log("skip (already in the KI Village range):", doc.slug);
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
      known.add(`${fold(doc.name)} ${fold(doc.nicotine)}`);
      log("created:", doc.slug, doc.nicotine + "mg", "£" + doc.price, doc.images[0]);
    } catch (err) {
      if (!err || err.code !== 11000) throw err;
      skipped++;
      log("skip (slug already used, left untouched):", doc.slug);
    }
  }

  const after = await products.countDocuments({
    brand: { $regex: "^ki(\\s+village)?$", $options: "i" },
  });
  log("created:", created, "| skipped:", skipped, "| ki village count after:", after);
  return { created, skipped, before, after, lines, price: STANDARD_CAN_PRICE };
}

module.exports = { ensureKiProducts, isKiVillageBrand, BRAND };
