const POSTAL_FEE = 5.99;
const POSTAL_FREE_CANS = 10;
const YOTI_PASS_DAYS = 90;

function envOn(name) {
  return String(process.env[name] || "").trim().toLowerCase() === "true";
}

function postalDeliveryEnabled(settings) {
  return envOn("POSTAL_DELIVERY_ENABLED") && settings?.postalDeliveryEnabled === true;
}

function yotiAgeCheckEnabled(settings) {
  return envOn("YOTI_AGE_CHECK_ENABLED") && settings?.yotiAgeCheckEnabled === true;
}

function deliveryFlags(settings) {
  return {
    postalEnabled: postalDeliveryEnabled(settings),
    yotiEnabled: yotiAgeCheckEnabled(settings),
    dispatchCutoff: String(settings?.postalDispatchCutoff || "").trim(),
  };
}

module.exports = {
  POSTAL_FEE,
  POSTAL_FREE_CANS,
  YOTI_PASS_DAYS,
  postalDeliveryEnabled,
  yotiAgeCheckEnabled,
  deliveryFlags,
};
