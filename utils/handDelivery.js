// Hand Delivery — Snus Village (3 Dec 2026).
// Hand delivery is offered within a 2-mile radius of the Edgware Road
// shop (89 Edgware Road, London W2 2HX). Fee £4.99 for any order size,
// FREE when the cart holds 100+ cans in total.
//
// Eligibility is checked from the customer's postcode with the free
// postcodes.io lookup (no API key). Distance is straight-line
// (haversine) between the two postcode centroids — the standard way
// radius delivery is normally calculated.
const SHOP_POSTCODE = "W2 2HX";
const SHOP_LAT = 51.51597;
const SHOP_LON = -0.164735;
const HAND_DELIVERY_RADIUS_MILES = 2;
const HAND_DELIVERY_FEE = 4.99;
const HAND_DELIVERY_FREE_CANS = 100;

function handDeliveryFeeFor(totalCans) {
  return Number(totalCans) >= HAND_DELIVERY_FREE_CANS ? 0 : HAND_DELIVERY_FEE;
}

function totalCansInCart(cart) {
  return (cart?.items || []).reduce((sum, item) => {
    // Heated devices are not pouch cans, so they do not count toward
    // the 100-can free hand-delivery offer.
    const kind = String(item?.product?.kind || "").toLowerCase();
    if (kind === "device" || kind === "vape") return sum;
    if (/^vapes?$/i.test(String(item?.product?.category || ""))) return sum;
    return sum + (Number(item.quantity) || 0);
  }, 0);
}

function distanceMiles(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 3958.8; // Earth radius, miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const postcodeCache = new Map();

async function lookupPostcode(postcode) {
  const cleaned = String(postcode || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
  if (!cleaned) return null;
  if (postcodeCache.has(cleaned)) return postcodeCache.get(cleaned);

  const response = await fetch(
    `https://api.postcodes.io/postcodes/${encodeURIComponent(cleaned)}`,
    { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) }
  );
  // 400/404 mean this is not a real UK postcode. Anything else (429, 5xx,
  // a blocked lookup) is the service failing — do not cache it as "invalid"
  // or the next attempt will keep rejecting a genuine London postcode.
  if (response.status === 400 || response.status === 404) {
    postcodeCache.set(cleaned, null);
    return null;
  }
  if (!response.ok) {
    throw new Error(`Postcode lookup returned ${response.status}`);
  }
  const data = await response.json();
  const result = data?.result;
  if (!result || typeof result.latitude !== "number" || typeof result.longitude !== "number") {
    postcodeCache.set(cleaned, null);
    return null;
  }
  const coords = { latitude: result.latitude, longitude: result.longitude };
  postcodeCache.set(cleaned, coords);
  return coords;
}

// Returns { ok, distanceMiles, reason } — ok=true when the postcode is a
// real UK postcode within the hand-delivery radius of the shop.
async function checkHandDelivery(postcode) {
  let coords;
  try {
    coords = await lookupPostcode(postcode);
  } catch (error) {
    // If the lookup service itself is unreachable, do not block the sale:
    // accept the order and let the shop confirm by phone.
    console.log("Hand delivery postcode lookup failed:", error.message);
    return { ok: true, distanceMiles: null, reason: "lookup_unavailable" };
  }
  if (!coords) {
    return { ok: false, distanceMiles: null, reason: "invalid_postcode" };
  }
  const miles = distanceMiles(SHOP_LAT, SHOP_LON, coords.latitude, coords.longitude);
  return {
    ok: miles <= HAND_DELIVERY_RADIUS_MILES,
    distanceMiles: Number(miles.toFixed(2)),
    reason: miles <= HAND_DELIVERY_RADIUS_MILES ? "within_radius" : "outside_radius",
  };
}

const HAND_DELIVERY_LABEL = "Hand Delivery (within 2 miles of Edgware Road)";
const OUTSIDE_RADIUS_MESSAGE =
  "Hand delivery is only available within 2 miles of our Edgware Road shop (W2 2HX). Please choose Pay & Collect at Edgware Road, or call us on +44 7777 222771 and we will try to help.";
const INVALID_POSTCODE_MESSAGE =
  "That postcode could not be found. Please check it, or choose Pay & Collect at Edgware Road.";

function formatPostcode(postcode) {
  return String(postcode || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}

// UK outward code only, e.g. "SW19 5AE" -> "SW19". Never keep the inward half.
function outwardPostcode(postcode) {
  const compact = String(postcode || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (compact.length < 5) return "";
  const outward = compact.slice(0, -3);
  return /^[A-Z]{1,2}[0-9][A-Z0-9]?$/.test(outward) ? outward : "";
}

function publicHandDeliveryResult(check, postcode) {
  const reason = check?.reason || "";
  if (reason === "lookup_unavailable") {
    return { ok: true, reason, message: "" };
  }
  if (reason === "invalid_postcode") {
    return { ok: false, reason, message: INVALID_POSTCODE_MESSAGE };
  }
  if (reason === "outside_radius" || check?.ok === false) {
    return { ok: false, reason: "outside_radius", message: OUTSIDE_RADIUS_MESSAGE };
  }
  const shown = formatPostcode(postcode);
  return {
    ok: true,
    reason: "within_radius",
    message: shown ? `We can hand deliver to ${shown}.` : "We can hand deliver to this postcode.",
  };
}

module.exports = {
  SHOP_POSTCODE,
  HAND_DELIVERY_RADIUS_MILES,
  HAND_DELIVERY_FEE,
  HAND_DELIVERY_FREE_CANS,
  HAND_DELIVERY_LABEL,
  OUTSIDE_RADIUS_MESSAGE,
  INVALID_POSTCODE_MESSAGE,
  handDeliveryFeeFor,
  totalCansInCart,
  distanceMiles,
  checkHandDelivery,
  formatPostcode,
  outwardPostcode,
  publicHandDeliveryResult,
};
