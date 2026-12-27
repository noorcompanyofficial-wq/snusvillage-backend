function isCaffeineProduct(product) {
  if (!product) return false;
  if (String(product.caffeine || "").trim()) return true;
  const hay = `${product.sku || ""} ${product.slug || ""} ${product.name || ""}`;
  return /caffeine/i.test(hay);
}

function caffeineAmount(product) {
  const fromField = String(product?.caffeine || "").replace(/[^\d.]/g, "");
  if (fromField) return fromField;
  const fromSku = String(product?.sku || "").match(/(\d+(?:\.\d+)?)\s*MG/i);
  return fromSku ? fromSku[1] : "";
}

module.exports = { isCaffeineProduct, caffeineAmount };
