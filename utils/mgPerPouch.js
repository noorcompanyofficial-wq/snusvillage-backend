// Bahrain eligibility uses a confirmed milligram-per-pouch figure.
// We only copy a value when the catalogue already stores a plain number
// in `nicotine` or `mgPerPouch`. Anything else stays unknown.

function parseMg(value) {
  if (value === 0 || value === "0") return 0;
  if (value == null || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  const raw = String(value).trim().toLowerCase().replace(/,/g, ".");
  const match = raw.match(/^(\d+(?:\.\d+)?)\s*(mg)?$/);
  if (!match) return null;
  const mg = Number(match[1]);
  return Number.isFinite(mg) ? mg : null;
}

function confirmedMgPerPouch(product) {
  const stored = parseMg(product?.mgPerPouch);
  if (stored != null) return stored;
  return parseMg(product?.nicotine);
}

function isPouchProduct(product) {
  const kind = String(product?.kind || "").toLowerCase();
  const category = String(product?.category || "");
  const brand = String(product?.brand || "");
  if (kind === "device" || kind === "vape" || kind === "lozenge") return false;
  if (/^vapes?$/i.test(category) || /^ignite$/i.test(brand) || /^iluma$/i.test(brand)) return false;
  if (/lozenge/i.test(`${product?.name || ""} ${product?.slug || ""}`)) return false;
  return true;
}

function bahrainStrengthStatus(product) {
  if (!isPouchProduct(product)) return "ineligible";
  const mg = confirmedMgPerPouch(product);
  if (mg == null) return "unknown";
  if (mg > 20) return "ineligible";
  return "eligible";
}

async function ensureMgPerPouch(connection) {
  const Product = require("../models/Products");
  if (!connection || connection.readyState !== 1) return { updated: 0 };
  const products = await Product.find({
    $or: [{ mgPerPouch: { $exists: false } }, { mgPerPouch: null }],
  })
    .select("nicotine mgPerPouch")
    .lean();

  let updated = 0;
  for (const product of products) {
    const mg = parseMg(product.nicotine);
    if (mg == null) continue;
    await Product.updateOne({ _id: product._id }, { $set: { mgPerPouch: mg } });
    updated += 1;
  }
  return { updated };
}

module.exports = {
  parseMg,
  confirmedMgPerPouch,
  isPouchProduct,
  bahrainStrengthStatus,
  ensureMgPerPouch,
};
