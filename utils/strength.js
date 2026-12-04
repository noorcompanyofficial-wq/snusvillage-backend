// One strength scale for cards, filters, the shop sidebar and the picker.
// Light <=6mg, Normal above 6 and under 12, Strong 12-20, Extra strong over 20.
// The stored LOW/MEDIUM/STRONG field is only a fallback when a can has no mg.

const TIERS = [
  {
    id: "light",
    label: "Light",
    color: "#22c55e",
    pct: 25,
    range: "Up to 6mg",
    bar: "sp-1",
    legacy: ["LOW", "LIGHT"],
  },
  {
    id: "normal",
    label: "Normal",
    color: "#3b82f6",
    pct: 50,
    range: "6–12mg",
    bar: "sp-2",
    legacy: ["MEDIUM", "NORMAL"],
  },
  {
    id: "strong",
    label: "Strong",
    color: "#f59e0b",
    pct: 75,
    range: "12–20mg",
    bar: "sp-3",
    legacy: ["STRONG"],
  },
  {
    id: "extra",
    label: "Extra strong",
    color: "#ef4444",
    pct: 100,
    range: "Over 20mg",
    bar: "sp-4",
    legacy: ["X-STRONG", "EXTREME", "EXTRA", "EXTRA STRONG", "EXTRA-STRONG"],
  },
];

function parseMg(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const match = String(value == null ? "" : value).match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : null;
}

function tierById(value) {
  const key = String(value || "")
    .toUpperCase()
    .replace(/_/g, " ")
    .trim();
  if (!key) return null;
  return TIERS.find((tier) => tier.id.toUpperCase() === key || tier.legacy.includes(key)) || null;
}

function tierOfMg(mg) {
  if (mg == null || mg === "") return null;
  const n = Number(mg);
  if (!Number.isFinite(n)) return null;
  if (n <= 6) return TIERS[0];
  if (n < 12) return TIERS[1];
  if (n <= 20) return TIERS[2];
  return TIERS[3];
}

function mgOfProduct(product) {
  if (!product) return null;
  if (product.nicotine != null && String(product.nicotine).trim() !== "") {
    const fromNicotine = parseMg(product.nicotine);
    if (fromNicotine != null) return fromNicotine;
  }
  const fromName = String(product.name || "").match(/(\d+(?:\.\d+)?)\s*mg\b/i);
  if (fromName) return parseFloat(fromName[1]);
  if (product.mg != null && product.nicotine == null) {
    const fromMg = parseMg(product.mg);
    if (fromMg != null) return fromMg;
  }
  return null;
}

function tierOf(product) {
  const fromMg = tierOfMg(mgOfProduct(product));
  if (fromMg) return fromMg;
  return tierById(product && product.strength) || TIERS[1];
}

module.exports = {
  TIERS,
  parseMg,
  tierById,
  tierOfMg,
  mgOfProduct,
  tierOf,
};
