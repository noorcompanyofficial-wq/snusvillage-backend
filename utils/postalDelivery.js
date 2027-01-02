const { totalCans } = require("./mixAndMatch");
const { POSTAL_FEE, POSTAL_FREE_CANS } = require("./deliveryFlags");

const UK_NATIONS = new Set(["England", "Scotland", "Wales", "Northern Ireland"]);
const IGNITE_MESSAGE =
  "Ignite vapes are only available for hand delivery or Pay & Collect in London.";
const NON_UK_MESSAGE =
  "Postal delivery is only available to addresses in England, Scotland, Wales and Northern Ireland.";
const BFPO_MESSAGE = "We cannot post orders to BFPO addresses.";
const POSTAL_LABEL = "Royal Mail Tracked 48";

function cartHasIgnite(cart) {
  return (cart?.items || []).some((item) => {
    const product = item?.product || {};
    const kind = String(product.kind || "").toLowerCase();
    const category = String(product.category || "");
    const brand = String(product.brand || "");
    return kind === "vape" || /^vapes?$/i.test(category) || /^ignite$/i.test(brand);
  });
}

function postalFeeFor(cart) {
  // Every pouch can counts, including Siberia Red. Bundle pricing is separate.
  return totalCans(cart) >= POSTAL_FREE_CANS ? 0 : POSTAL_FEE;
}

function normalisePostcode(postcode) {
  return String(postcode || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}

function isBfpo(postcode) {
  const compact = normalisePostcode(postcode).replace(/\s+/g, "");
  return compact.startsWith("BF") || compact.includes("BFPO");
}

async function lookupUkPostcode(postcode) {
  const cleaned = normalisePostcode(postcode);
  if (!cleaned) return { ok: false, reason: "invalid" };
  if (isBfpo(cleaned)) return { ok: false, reason: "bfpo" };

  const compact = cleaned.replace(/\s+/g, "");
  if (/^(GY|JE|IM)/.test(compact)) return { ok: false, reason: "outside_uk" };

  const response = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(cleaned)}`, {
    headers: { Accept: "application/json" },
  });
  if (response.status === 400 || response.status === 404) {
    return { ok: false, reason: "invalid" };
  }
  if (!response.ok) {
    throw new Error(`Postcode lookup returned ${response.status}`);
  }
  const data = await response.json();
  const country = String(data?.result?.country || "");
  if (!UK_NATIONS.has(country)) return { ok: false, reason: "outside_uk" };
  return { ok: true, country };
}

async function checkPostalAddress(postcode) {
  if (isBfpo(postcode)) return { ok: false, message: BFPO_MESSAGE };
  try {
    const result = await lookupUkPostcode(postcode);
    if (result.ok) return result;
    if (result.reason === "bfpo") return { ok: false, message: BFPO_MESSAGE };
    return { ok: false, message: NON_UK_MESSAGE };
  } catch (error) {
    console.log("Postal postcode lookup failed:", error.message);
    return { ok: false, message: "We could not check that postcode just now. Please try again." };
  }
}

module.exports = {
  IGNITE_MESSAGE,
  NON_UK_MESSAGE,
  BFPO_MESSAGE,
  POSTAL_LABEL,
  cartHasIgnite,
  postalFeeFor,
  checkPostalAddress,
  isBfpo,
};
