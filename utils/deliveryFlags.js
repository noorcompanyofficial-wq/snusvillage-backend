const POSTAL_FEE = 5.99;
const POSTAL_FREE_CANS = 10;

function envOn(name) {
  return String(process.env[name] || "").trim().toLowerCase() === "true";
}

function postalDeliveryEnabled(settings) {
  return envOn("POSTAL_DELIVERY_ENABLED") && settings?.postalDeliveryEnabled === true;
}

function yotiAgeCheckEnabled(settings) {
  return envOn("YOTI_AGE_CHECK_ENABLED") && settings?.yotiAgeCheckEnabled === true;
}

function bahrainDeliveryEnabled(settings) {
  return envOn("BAHRAIN_DELIVERY_ENABLED") && settings?.bahrainDeliveryEnabled === true;
}

function bahrainShippingFee(settings) {
  if (settings?.bahrainShippingFee === "" || settings?.bahrainShippingFee == null) return null;
  const fee = Number(settings.bahrainShippingFee);
  return Number.isFinite(fee) && fee >= 0 ? fee : null;
}

function deliveryFlags(settings) {
  return {
    postalEnabled: postalDeliveryEnabled(settings),
    yotiEnabled: yotiAgeCheckEnabled(settings),
    bahrainEnabled: bahrainDeliveryEnabled(settings),
    bahrainShippingFee: bahrainShippingFee(settings),
    bahrainCourierName: String(settings?.bahrainCourierName || "").trim(),
    collectionHoldDays: String(settings?.collectionHoldDays || "").trim(),
    dispatchCutoff: String(settings?.postalDispatchCutoff || "").trim(),
  };
}

module.exports = {
  POSTAL_FEE,
  POSTAL_FREE_CANS,
  postalDeliveryEnabled,
  yotiAgeCheckEnabled,
  bahrainDeliveryEnabled,
  bahrainShippingFee,
  deliveryFlags,
};
