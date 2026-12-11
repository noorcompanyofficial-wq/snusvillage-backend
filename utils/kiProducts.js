// Idempotent KI Origin Collection. Inserts missing slugs and refreshes
// copy, price and the flavour image on KI slugs that already exist.
// Stock is left alone on refresh. Other brands are never written.
const { STANDARD_CAN_PRICE } = require("./mixAndMatch");

const WARNING = "This product contains nicotine, which is addictive. For adults aged 18 and over only.";

// Copy is taken from the KI Origin Collection line sheet and the
// Front/Back sell sheets. 3mg and 9mg of a flavour share one image.
const RANGE = [
  {
    flavour: "Hokkaido Mint",
    image: "hokkaido-mint",
    hero: true,
    variants: [
      {
        mg: 3,
        strength: "LOW",
        sku: "90030302",
        barcode: "1230000323086",
        description:
          "Hokkaido Mint is the high-menthol flavour in the KI Origin Collection. It tastes like a cooling wave of mint: intensely herbal and brisk, with fresh mint, spearmint and menthol on the aroma, and menthol, fresh mint and a savoury umami note on the palate. A light note of monk fruit softens the brightness.\n\n" +
          "This 3mg tin is chef-crafted in small batches and naturally sweetened with monk fruit. KI Village stocks it in the Origin Collection. Each tin holds 18 pouches and weighs 25g.\n\n" +
          "FAQ\n" +
          "What does KI Hokkaido Mint taste like?\n" +
          "A bracing, herbal mint with the highest menthol of the KI range, eased by a light monk fruit sweetness.\n" +
          "How many pouches are in the tin?\n" +
          "18 pouches. The tin is 25g.\n" +
          "Is this the stronger Hokkaido Mint?\n" +
          "No. This tin is 3mg. The same flavour is also available at 9mg.\n\n" +
          WARNING,
      },
      {
        mg: 9,
        strength: "MEDIUM",
        sku: "90030902",
        barcode: "1230000323109",
        description:
          "KI describes Hokkaido Mint as standing on a snow-capped mountain in the middle of summer: an icy burst of premium mint, herbal green freshness underneath, and the highest menthol in the range. Monk fruit adds a subtle sweetness that eases the intensity.\n\n" +
          "The 9mg tin keeps that chef-crafted profile at the higher strength in the Origin Collection. Naturally sweetened with monk fruit, packed as 18 pouches in a 25g tin, and listed on KI Village beside the 3mg version.\n\n" +
          "FAQ\n" +
          "What is in the Hokkaido Mint aroma?\n" +
          "Fresh mint, spearmint and menthol. The taste is menthol, fresh mint and umami.\n" +
          "How strong is this tin?\n" +
          "9mg of nicotine per pouch. KI also makes Hokkaido Mint at 3mg.\n" +
          "What stays the same at 9mg?\n" +
          "The flavour, the monk fruit sweetener, and the 18-pouch, 25g tin.\n\n" +
          WARNING,
      },
    ],
  },
  {
    flavour: "Yuzu Mint",
    image: "yuzu-mint",
    variants: [
      {
        mg: 3,
        strength: "LOW",
        sku: "90010302",
        barcode: "1230000323000",
        description:
          "Yuzu Mint pairs verdant mint with the delicate citrus of yuzu. KI calls it crisp, clean and quietly composed, like lemon-limeade in a sunshower. Aroma notes are fresh mint, lime zest and menthol. The taste runs through citrus zest, fresh mint, umami, yuzu juice and menthol, with a floral lift.\n\n" +
          "The 3mg tin is the lighter Yuzu Mint in the KI Origin Collection on KI Village. Chef-crafted, small batch, naturally sweetened with monk fruit. 18 pouches per tin, 25g.\n\n" +
          "FAQ\n" +
          "What does Yuzu Mint taste like?\n" +
          "Cooling mint lifted by yuzu citrus and a light floral note, with a little umami underneath.\n" +
          "How is it sweetened?\n" +
          "Naturally, with monk fruit.\n" +
          "Which strength is this?\n" +
          "3mg. Yuzu Mint is also sold at 9mg, in the same 18-pouch tin.\n\n" +
          WARNING,
      },
      {
        mg: 9,
        strength: "MEDIUM",
        sku: "90010902",
        barcode: "1230000323024",
        description:
          "Japan's yuzu meets herbaceous mint in this KI flavour: a crisp cooling sensation, citrus zest and juice, and subtle floral undertones. The sell sheet describes it as fresh, refined and uplifting.\n\n" +
          "This is the 9mg Yuzu Mint tin. The chef-crafted recipe and monk fruit sweetener match the 3mg tin, with more nicotine per pouch. 18 pouches, 25g, in the KI Village Origin Collection.\n\n" +
          "FAQ\n" +
          "What are the aroma notes?\n" +
          "Fresh mint, lime zest and menthol.\n" +
          "What does the flavour finish on?\n" +
          "Citrus zest, fresh mint, yuzu juice, menthol and a savoury umami note.\n" +
          "How many pouches, and at what strength?\n" +
          "18 pouches in a 25g tin, at 9mg. A 3mg tin of the same flavour is listed separately.\n\n" +
          WARNING,
      },
    ],
  },
  {
    flavour: "Satsuma Citrus",
    image: "satsuma-citrus",
    variants: [
      {
        mg: 3,
        strength: "LOW",
        sku: "90230302",
        barcode: "1230000323161",
        description:
          "Satsuma Citrus is built on the natural sweetness and low acidity of satsuma mandarin. Fragrant peel oils add brightness, and the flavour eases into a soft, honey-kissed finish. The aroma is lime zest and orange juice. Taste notes are satsuma mandarin, honey, orange zest and marmalade.\n\n" +
          "The 3mg tin is chef-crafted and naturally sweetened with monk fruit. KI Village lists it in the Origin Collection. 18 pouches per tin, 25g.\n\n" +
          "FAQ\n" +
          "What does Satsuma Citrus taste like?\n" +
          "Bright satsuma mandarin and peel oils, finishing soft and honeyed, with a marmalade note.\n" +
          "Is the sweetness from sugar?\n" +
          "KI sweetens this flavour naturally with monk fruit.\n" +
          "What strength is this can?\n" +
          "3mg. The same Satsuma Citrus flavour is also available at 9mg.\n\n" +
          WARNING,
      },
      {
        mg: 9,
        strength: "MEDIUM",
        sku: "90230902",
        barcode: "1230000323185",
        description:
          "KI compares Satsuma Citrus to fresh-squeezed orange juice: sunlit, juicy and honeyed, with mandarin peel oils lifting the fruit and a honeyed finish that lingers. The mandarin is the low-acidity heart of the flavour.\n\n" +
          "This 9mg tin is the stronger Satsuma Citrus in the Origin Collection. Small batch, chef-crafted, naturally sweetened with monk fruit, 18 pouches in a 25g tin, on KI Village.\n\n" +
          "FAQ\n" +
          "Which fruit is this?\n" +
          "Satsuma mandarin, with aromatic peel oils and a honeyed finish.\n" +
          "What is the aroma?\n" +
          "Lime zest and orange juice, with a taste of satsuma, honey, orange zest and marmalade.\n" +
          "How is the 9mg tin packed?\n" +
          "18 pouches, 25g. A 3mg Satsuma Citrus tin uses the same pack size.\n\n" +
          WARNING,
      },
    ],
  },
  {
    flavour: "Tokyo Cola",
    image: "tokyo-cola",
    variants: [
      {
        mg: 3,
        strength: "LOW",
        sku: "90190302",
        barcode: "1230000323123",
        description:
          "Tokyo Cola is KI's Japanese craft cola: traditional spice met with bright yuzu and citrus peel, finished with ginger. Aroma notes are cola, cinnamon and vanilla taffy. The taste is cola, vanilla, orange zest, ginger and cinnamon spice.\n\n" +
          "The 3mg tin is chef-crafted in small batches and naturally sweetened with monk fruit. It sits in the KI Village Origin Collection. 18 pouches, 25g.\n\n" +
          "FAQ\n" +
          "What does Tokyo Cola taste like?\n" +
          "Spiced craft cola with yuzu, citrus peel, ginger, cinnamon and a vanilla note.\n" +
          "What spices are in it?\n" +
          "Cinnamon, clove, nutmeg, coriander and vanilla, lifted by yuzu and finished with ginger.\n" +
          "How strong is this tin?\n" +
          "3mg per pouch, 18 pouches in a 25g tin. A 9mg Tokyo Cola is listed as well.\n\n" +
          WARNING,
      },
      {
        mg: 9,
        strength: "MEDIUM",
        sku: "90190902",
        barcode: "1230000323147",
        description:
          "KI's Tokyo Cola balances darker cola spice with a citrus lift: cinnamon, clove, nutmeg, coriander and vanilla, brightened by yuzu and citrus peel, then finished with fresh ginger. The brand calls the mood spiced, bright and nostalgic.\n\n" +
          "This is the 9mg tin. The flavour and the monk fruit sweetener match the 3mg Tokyo Cola; the nicotine per pouch is higher. Chef-crafted, 18 pouches, 25g, sold in KI Village.\n\n" +
          "FAQ\n" +
          "What is the aroma?\n" +
          "Cola, cinnamon and vanilla taffy.\n" +
          "What is the taste?\n" +
          "Cola, vanilla, orange zest, ginger and cinnamon spice.\n" +
          "What is in the tin?\n" +
          "18 pouches at 9mg, in a 25g can. The 3mg Tokyo Cola is the lighter option of the same flavour.\n\n" +
          WARNING,
      },
    ],
  },
  {
    flavour: "Maple Coffee",
    image: "maple-coffee",
    variants: [
      {
        mg: 3,
        strength: "LOW",
        sku: "90020302",
        barcode: "1230000323048",
        description:
          "Maple Coffee brings roasted coffee and mellow maple together, grounded by a savoury whisper of tamari. KI calls it quietly indulgent. The aroma is roasted coffee, notes of chocolate and a hint of maple. Taste notes are dark chocolate, maple syrup, coffee, a hint of cream and hazelnut.\n\n" +
          "The 3mg tin is chef-crafted, small batch, and naturally sweetened with monk fruit. KI Village lists it in the Origin Collection. 18 pouches per tin, 25g.\n\n" +
          "FAQ\n" +
          "What does Maple Coffee taste like?\n" +
          "Roasted coffee and mellow maple, with dark chocolate, a hint of cream and hazelnut, and a savoury tamari note.\n" +
          "How is it sweetened?\n" +
          "Naturally, with monk fruit.\n" +
          "What strength is this?\n" +
          "3mg. Maple Coffee is also available at 9mg, in the same 18-pouch, 25g tin.\n\n" +
          WARNING,
      },
      {
        mg: 9,
        strength: "MEDIUM",
        sku: "90020902",
        barcode: "1230000323062",
        description:
          "Deep roasted coffee, velvety maple and a lingering tamari umami are the three notes KI gives Maple Coffee. The aroma is roasted coffee with chocolate and a hint of maple. It is the warm, indulgent flavour in the Origin Collection.\n\n" +
          "This 9mg tin keeps that chef-crafted profile at the higher strength. Naturally sweetened with monk fruit. 18 pouches in a 25g tin, on KI Village next to the 3mg Maple Coffee.\n\n" +
          "FAQ\n" +
          "What are the taste notes?\n" +
          "Dark chocolate, maple syrup, coffee, a hint of cream and hazelnut, with tamari underneath.\n" +
          "Is this the lighter tin?\n" +
          "No. This one is 9mg. The 3mg Maple Coffee is the lighter tin of the same flavour.\n" +
          "How many pouches?\n" +
          "18 per tin. The tin weighs 25g.\n\n" +
          WARNING,
      },
    ],
  },
];

function slugify(flavour, mg) {
  return `ki-${flavour.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${mg}mg`;
}

function isKiBrand(value) {
  return /^ki$/i.test(String(value || "").trim());
}

function buildDoc(flavour, image, hero, variant, now) {
  const name = `KI - ${flavour.toUpperCase()}`;
  const slug = slugify(flavour, variant.mg);
  const createdAt = new Date(now.getTime() + (hero ? 60 * 1000 : 0));
  return {
    name,
    slug,
    description: variant.description,
    price: STANDARD_CAN_PRICE,
    discountPrice: 0,
    images: [`/images/products/ki/${image}.webp`],
    brand: "KI",
    flavour,
    category: "KI Village",
    sku: variant.sku,
    barcode: variant.barcode,
    supplier: "",
    supplierCode: "",
    costPrice: 0,
    stock: 100,
    nicotine: String(variant.mg),
    strength: variant.strength,
    pouchesPerCan: 18,
    format: "",
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    showSaleBadge: false,
    seoTitle: `${flavour} Nicotine Pouches | KI | ${variant.mg}mg`,
    seoDescription: `KI ${flavour} nicotine pouches, ${variant.mg}mg. Chef-crafted and naturally sweetened with monk fruit. 18 pouches per tin. KI Village. For adults 18 and over.`,
    createdAt,
    updatedAt: now,
    __v: 0,
  };
}

async function refreshExisting(products, existing, doc) {
  const { stock, createdAt, ...refresh } = doc;
  await products.updateOne(
    { _id: existing._id, brand: { $regex: "^ki$", $options: "i" } },
    { $set: { ...refresh, updatedAt: new Date() } }
  );
}

async function ensureKiProducts(connection) {
  if (!connection || !connection.db) {
    throw new Error("MongoDB is not connected");
  }
  const products = connection.db.collection("products");
  const before = await products.countDocuments({ brand: { $regex: "^ki$", $options: "i" } });
  const now = new Date();
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const line of RANGE) {
    for (const variant of line.variants) {
      const doc = buildDoc(line.flavour, line.image, line.hero, variant, now);
      const existing = await products.findOne(
        { slug: doc.slug },
        { projection: { _id: 1, stock: 1, brand: 1 } }
      );
      if (existing && !isKiBrand(existing.brand)) {
        skipped++;
        continue;
      }
      if (!existing) {
        try {
          await products.insertOne(doc);
          created++;
          continue;
        } catch (err) {
          if (!err || err.code !== 11000) throw err;
          const raced = await products.findOne(
            { slug: doc.slug },
            { projection: { _id: 1, stock: 1, brand: 1 } }
          );
          if (!raced || !isKiBrand(raced.brand)) {
            skipped++;
            continue;
          }
          await refreshExisting(products, raced, doc);
          updated++;
          continue;
        }
      }
      await refreshExisting(products, existing, doc);
      updated++;
    }
  }

  const after = await products.countDocuments({ brand: { $regex: "^ki$", $options: "i" } });
  return { created, updated, skipped, before, after, price: STANDARD_CAN_PRICE };
}

module.exports = { ensureKiProducts };
