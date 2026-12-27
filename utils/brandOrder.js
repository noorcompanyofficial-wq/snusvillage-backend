const LOWER_STRENGTHS = [
  "WHITE FOX",
  "NORDIC SPIRIT",
  "UBBS",
  "VELO",
  "77",
  "KILLA",
  "RUSH",
  "HIT",
  "NIC NAC",
  "SUAVE",
  "KI VILLAGE",
];

const STRONGER_STRENGTHS = ["SIBERIA", "PABLO", "CUBA", "ICEBERG", "GARANT"];

const BRAND_ORDER = LOWER_STRENGTHS.concat(STRONGER_STRENGTHS, ["ILUMA", "IGNITE"]);

function normBrand(name) {
  return String(name || "")
    .toUpperCase()
    .replace(/Ü/g, "U")
    .replace(/\s+/g, " ")
    .trim();
}

const rank = new Map(BRAND_ORDER.map((name, index) => [name, index]));

function mongoBrandKey(field = "$brand") {
  return {
    $toUpper: {
      $trim: { input: { $ifNull: [field, ""] } },
    },
  };
}

function mongoBrandRank(field = "$brand") {
  const branches = BRAND_ORDER.map((name, index) => {
    const key = mongoBrandKey(field);
    if (name === "UBBS") {
      return { case: { $in: [key, ["UBBS", "ÜBBS"]] }, then: index };
    }
    return { case: { $eq: [key, name] }, then: index };
  });
  return { $switch: { branches, default: BRAND_ORDER.length } };
}

function brandRankOf(name) {
  const key = normBrand(name);
  return rank.has(key) ? rank.get(key) : BRAND_ORDER.length;
}

function sortProducts(products) {
  return products.slice().sort((a, b) => {
    const ra = brandRankOf(a && a.brand);
    const rb = brandRankOf(b && b.brand);
    if (ra !== rb) return ra - rb;
    const na = normBrand(a && a.brand);
    const nb = normBrand(b && b.brand);
    if (na !== nb) return na.localeCompare(nb);
    const ca = new Date((a && a.createdAt) || 0).getTime();
    const cb = new Date((b && b.createdAt) || 0).getTime();
    if (ca !== cb) return cb - ca;
    return String((a && a.name) || "").localeCompare(String((b && b.name) || ""));
  });
}

function sortBrands(items, nameOf) {
  const getName = typeof nameOf === "function" ? nameOf : (item) => item;
  return items.slice().sort((a, b) => {
    const na = normBrand(getName(a));
    const nb = normBrand(getName(b));
    const ra = rank.has(na) ? rank.get(na) : BRAND_ORDER.length;
    const rb = rank.has(nb) ? rank.get(nb) : BRAND_ORDER.length;
    if (ra !== rb) return ra - rb;
    return na.localeCompare(nb);
  });
}

module.exports = {
  LOWER_STRENGTHS,
  STRONGER_STRENGTHS,
  BRAND_ORDER,
  normBrand,
  sortBrands,
  mongoBrandKey,
  mongoBrandRank,
  sortProducts,
};
