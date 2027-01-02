const { totalCans } = require("./mixAndMatch");
const { cartHasIgnite } = require("./postalDelivery");
const { confirmedMgPerPouch, isPouchProduct } = require("./mgPerPouch");

const BAHRAIN_MAX_CANS = 20;
const BAHRAIN_MAX_MG = 20;
const BAHRAIN_COUNTRY = "Bahrain";
const CUSTOMS_NOTICE =
  "Bahrain customs duty, excise tax and VAT are charged by Bahrain Customs and paid by you on delivery.";

const POUCHES_ONLY_MESSAGE =
  "Bahrain orders can only contain nicotine pouches. Ignite vapes, kits, pods and heated-tobacco devices cannot be sent to Bahrain.";
const UNKNOWN_MG_MESSAGE =
  "Bahrain orders can only include pouches with a confirmed nicotine strength of 20mg per pouch or less. One or more items in this cart do not have a confirmed mg-per-pouch figure.";
const OVER_MG_MESSAGE =
  "Bahrain orders can only include pouches with 20mg of nicotine per pouch or less. Please remove any stronger cans.";
const MAX_CANS_MESSAGE = "Bahrain orders are limited to 20 cans.";
const FEE_UNSET_MESSAGE =
  "Bahrain delivery is not available to book yet because the international shipping price has not been set.";
const YOTI_REQUIRED_MESSAGE =
  "Bahrain orders need a Yoti age check before payment.";
const PHONE_MESSAGE = "Please enter a Bahrain phone number starting with +973.";
const ADDRESS_MESSAGE =
  "Please enter the Bahrain building, road, block and area. A postcode is optional.";

function cartPouchCount(cart) {
  return totalCans(cart);
}

function bahrainCartProblem(cart) {
  if (cartHasIgnite(cart) || (cart?.items || []).some((item) => !isPouchProduct(item?.product))) {
    return POUCHES_ONLY_MESSAGE;
  }
  for (const item of cart?.items || []) {
    const mg = confirmedMgPerPouch(item?.product);
    if (mg == null) return UNKNOWN_MG_MESSAGE;
    if (mg > BAHRAIN_MAX_MG) return OVER_MG_MESSAGE;
  }
  if (cartPouchCount(cart) > BAHRAIN_MAX_CANS) return MAX_CANS_MESSAGE;
  return "";
}

function bahrainCartEligible(cart) {
  return !bahrainCartProblem(cart);
}

function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

function isBahrainPhone(value) {
  const digits = digitsOnly(value);
  return digits.startsWith("973") && digits.length >= 11 && digits.length <= 12;
}

function isInternationalPhone(value) {
  const digits = digitsOnly(value);
  return digits.length >= 7 && digits.length <= 15;
}

function bahrainAddressFromBody(body) {
  const building = String(body.bahrainBuilding || "").trim();
  const road = String(body.bahrainRoad || "").trim();
  const block = String(body.bahrainBlock || "").trim();
  const area = String(body.bahrainArea || "").trim();
  const postcode = String(body.bahrainPostcode || body.postcode || "").trim();
  return { building, road, block, area, postcode };
}

function bahrainAddressOk(address) {
  return Boolean(address.building && address.road && address.block && address.area);
}

function formatBahrainAddress(address) {
  return [
    address.building ? `Building ${address.building}` : "",
    address.road ? `Road ${address.road}` : "",
    address.block ? `Block ${address.block}` : "",
    address.area || "",
  ]
    .filter(Boolean)
    .join(", ");
}

module.exports = {
  BAHRAIN_MAX_CANS,
  BAHRAIN_MAX_MG,
  BAHRAIN_COUNTRY,
  CUSTOMS_NOTICE,
  POUCHES_ONLY_MESSAGE,
  UNKNOWN_MG_MESSAGE,
  OVER_MG_MESSAGE,
  MAX_CANS_MESSAGE,
  FEE_UNSET_MESSAGE,
  YOTI_REQUIRED_MESSAGE,
  PHONE_MESSAGE,
  ADDRESS_MESSAGE,
  bahrainCartProblem,
  bahrainCartEligible,
  isBahrainPhone,
  isInternationalPhone,
  bahrainAddressFromBody,
  bahrainAddressOk,
  formatBahrainAddress,
  cartPouchCount,
};
