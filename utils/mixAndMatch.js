// Mix & Match FIXED bundle pricing — Snus Village online (v2, 3 Dec 2026).
// Replaces the old percentage tiers. Prices are the in-store prices:
//   1 can £5 · 2 for £9 · 3 for £12 · 5 for £20 · 10 for £38 · 50 for £180 · 100 for £350
// The cart total for any quantity is the CHEAPEST mix of those bundles
// (worked out exactly with a small dynamic-programming pass), e.g.
//   4 = 3+1 £17 · 5 = £20 tier · 6 = 3+3 £24 · 8 = 5+3 £32 · 9 = 3+3+3 £36 · 20 = 10+10 £76 · 60 = 50+10 £218
//
// Only £5 cans take part. A can whose unit price is not £5 (today that is
// SIBERIA Red at £7.99, which Hai wants kept at £7.99) is charged at its
// own price and does NOT count towards the bundle quantity.
//
// Change the prices here only — cart, checkout and product pages all read
// from this one file.
const MIX_AND_MATCH_BUNDLES = [
  { cans: 100, price: 350 },
  { cans: 50, price: 180 },
  { cans: 10, price: 38 },
  { cans: 5, price: 20 },
  { cans: 3, price: 12 },
  { cans: 2, price: 9 },
  { cans: 1, price: 5 },
];

// Kept under the old export name so routes that pass the table to the
// views keep working.
const MIX_AND_MATCH_TIERS = MIX_AND_MATCH_BUNDLES;

const STANDARD_CAN_PRICE = 5;

// Cheapest possible total for exactly n standard cans.
function bundleTotalFor(n) {
  if (!Number.isFinite(n) || n <= 0) return 0;
  const dp = new Array(n + 1).fill(Infinity);
  dp[0] = 0;
  for (let i = 1; i <= n; i++) {
    for (const b of MIX_AND_MATCH_BUNDLES) {
      if (b.cans <= i) dp[i] = Math.min(dp[i], dp[i - b.cans] + b.price);
    }
  }
  return dp[n];
}

function unitPriceOf(item) {
  return Number(item.priceAtTime || item.product?.price || 0);
}

function isPouchCan(item) {
  const kind = String(item?.product?.kind || "").toLowerCase();
  if (kind === "device" || kind === "vape") return false;
  if (/^vapes?$/i.test(String(item?.product?.category || ""))) return false;
  return true;
}

function isStandardCan(item) {
  return isPouchCan(item) && Math.abs(unitPriceOf(item) - STANDARD_CAN_PRICE) < 0.001;
}

function totalCans(cart) {
  return (cart?.items || [])
    .filter(isPouchCan)
    .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

function standardCans(cart) {
  return (cart?.items || [])
    .filter(isStandardCan)
    .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

function subtotalFor(cart) {
  return (cart?.items || []).reduce((sum, item) => sum + unitPriceOf(item) * (Number(item.quantity) || 0), 0);
}

// Returns the Mix & Match result for a cart:
//   cans         standard (£5) cans that take part in the bundles
//   excludedCans cans charged at their own price (e.g. SIBERIA Red £7.99)
//   subtotal     full price of the standard cans (cans × £5)
//   bundleTotal  what the standard cans actually cost after bundles
//   amount       £ saved (subtotal − bundleTotal) — added to the discount
//   percent      effective % saved on the standard cans (display only)
//   nextBundle   next named bundle above the current can count, if any
function mixAndMatchFor(cart) {
  const cans = standardCans(cart);
  const excludedCans = totalCans(cart) - cans;
  const subtotal = Number((cans * STANDARD_CAN_PRICE).toFixed(2));
  const bundleTotal = bundleTotalFor(cans);
  const amount = Number((subtotal - bundleTotal).toFixed(2));
  const percent = subtotal > 0 ? Math.round((amount / subtotal) * 100) : 0;
  const next = MIX_AND_MATCH_BUNDLES
    .filter((b) => b.cans > cans)
    .sort((a, b) => a.cans - b.cans)[0];
  const nextBundle = next ? { cans: next.cans, price: next.price } : null;
  // Backwards-compatible field used by the older templates.
  const nextTier = nextBundle ? { minCans: nextBundle.cans, percent: 0, price: nextBundle.price } : null;
  return { cans, excludedCans, percent, amount, subtotal, bundleTotal, nextBundle, nextTier };
}

module.exports = { MIX_AND_MATCH_BUNDLES, MIX_AND_MATCH_TIERS, STANDARD_CAN_PRICE, bundleTotalFor, totalCans, standardCans, subtotalFor, mixAndMatchFor };
