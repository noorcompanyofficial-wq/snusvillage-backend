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
];

const STRONGER_STRENGTHS = ["SIBERIA", "PABLO", "CUBA", "ICEBERG", "GARANT"];

const BRAND_ORDER = LOWER_STRENGTHS.concat(STRONGER_STRENGTHS);

function normBrand(name) {
  return String(name || "")
    .toUpperCase()
    .replace(/Ü/g, "U")
    .replace(/\s+/g, " ")
    .trim();
}

const rank = new Map(BRAND_ORDER.map((name, index) => [name, index]));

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
};
