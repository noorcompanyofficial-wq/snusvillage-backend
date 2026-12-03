// Mix & Match bulk pricing — Snus Village online.
// Tiers are based on the TOTAL number of cans in the cart, across ALL
// brands and flavours (that's what "Mix & Match" means in-store).
// Change the tiers here only — cart, checkout and the product pages
// all read from this one file.
//
// Tiers (total cans -> % off the whole pouches subtotal):
//   1-2 cans:  no discount
//   3-4 cans:  5% off
//   5-9 cans:  10% off
//   10-19 cans: 15% off
//   20+ cans:  20% off
const MIX_AND_MATCH_TIERS = [
  { minCans: 20, percent: 20 },
  { minCans: 10, percent: 15 },
  { minCans: 5, percent: 10 },
  { minCans: 3, percent: 5 },
];

function totalCans(cart) {
  return (cart?.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

function subtotalFor(cart) {
  return (cart?.items || []).reduce((sum, item) => {
    const price = Number(item.priceAtTime || item.product?.price || 0);
    return sum + price * (Number(item.quantity) || 0);
  }, 0);
}

// Returns { cans, percent, amount, nextTier } — amount is £ off.
function mixAndMatchFor(cart) {
  const cans = totalCans(cart);
  const subtotal = subtotalFor(cart);
  const tier = MIX_AND_MATCH_TIERS.find((t) => cans >= t.minCans) || null;
  const percent = tier ? tier.percent : 0;
  const amount = Number(((subtotal * percent) / 100).toFixed(2));
  const nextTier = MIX_AND_MATCH_TIERS.filter((t) => t.minCans > cans)
    .sort((a, b) => a.minCans - b.minCans)[0] || null;
  return { cans, percent, amount, subtotal, nextTier };
}

module.exports = { MIX_AND_MATCH_TIERS, totalCans, subtotalFor, mixAndMatchFor };
