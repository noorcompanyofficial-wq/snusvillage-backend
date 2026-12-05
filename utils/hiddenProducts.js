// Products that stay in the database but are not sold or shown.
// Add another object to hide a later product. A row matches when the
// brand text matches and the name, slug, or flavour contains `match`.
const HIDDEN_PRODUCTS = [
  {
    brand: "white fox",
    match: "spearmint",
    redirect: "/shop?brand=WHITE%20FOX",
  },
];

function fold(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hiddenRuleFor(product) {
  if (!product) return null;
  const brand = fold(product.brand).replace(/ /g, "");
  const hay = fold(`${product.name || ""} ${product.slug || ""} ${product.flavour || ""}`);
  return (
    HIDDEN_PRODUCTS.find((rule) => {
      const brandOk = brand.includes(fold(rule.brand).replace(/ /g, ""));
      const token = fold(rule.match);
      return brandOk && token && hay.includes(token);
    }) || null
  );
}

function isHiddenProduct(product) {
  return Boolean(hiddenRuleFor(product));
}

function hiddenRedirect(product) {
  return hiddenRuleFor(product)?.redirect || "/shop";
}

function hiddenMongoClause(rule) {
  const brand = escapeRegex(fold(rule.brand)).replace(/ /g, "\\s*");
  const token = escapeRegex(fold(rule.match));
  return {
    brand: { $regex: brand, $options: "i" },
    $or: [
      { name: { $regex: token, $options: "i" } },
      { slug: { $regex: token, $options: "i" } },
      { flavour: { $regex: token, $options: "i" } },
    ],
  };
}

// Spread into a public product query: { ...notHiddenFilter() }.
function notHiddenFilter() {
  if (!HIDDEN_PRODUCTS.length) return {};
  return { $nor: HIDDEN_PRODUCTS.map(hiddenMongoClause) };
}

module.exports = {
  HIDDEN_PRODUCTS,
  isHiddenProduct,
  hiddenRedirect,
  notHiddenFilter,
};
