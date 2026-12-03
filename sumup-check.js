// One-off diagnostic: check SumUp config + the test checkout from 3 Dec 2026.
// Logs ONLY booleans and status fields — never secret values.
const CHECKOUT_ID = "c-9f557994-bbf8-4dac-a436-17d273f186ed";

async function main() {
  const apiKey = process.env.SUMUP_API_KEY;
  const merchantCode = process.env.SUMUP_MERCHANT_CODE;
  console.log("hasApiKey:", Boolean(apiKey));
  console.log("hasMerchantCode:", Boolean(merchantCode));
  console.log("hasPublicKey:", Boolean(process.env.SUMUP_PUBLIC_KEY));
  if (!apiKey) return;

  const headers = { Authorization: `Bearer ${apiKey}` };

  try {
    const meRes = await fetch("https://api.sumup.com/v0.1/me", { headers });
    console.log("GET /me status:", meRes.status);
    const me = await meRes.json().catch(() => ({}));
    if (meRes.ok) {
      console.log("merchant_code_matches_env:", me.merchant_code === merchantCode);
      console.log("account_type:", me.account && me.account.type);
      console.log("country:", me.country);
    } else {
      console.log("me error:", me.message || me.detail || JSON.stringify(me).slice(0, 200));
    }
  } catch (e) {
    console.log("me fetch failed:", e.message);
  }

  try {
    const coRes = await fetch(`https://api.sumup.com/v0.1/checkouts/${CHECKOUT_ID}`, { headers });
    console.log("GET checkout status:", coRes.status);
    const co = await coRes.json().catch(() => ({}));
    if (coRes.ok) {
      console.log("checkout.status:", co.status);
      console.log("checkout.amount:", co.amount, co.currency);
      console.log("checkout.has_hosted_url:", Boolean(co.hosted_checkout_url));
      console.log("checkout.date:", co.date);
      console.log("checkout.valid_until:", co.valid_until);
    } else {
      console.log("checkout error:", co.message || co.detail || JSON.stringify(co).slice(0, 200));
    }
  } catch (e) {
    console.log("checkout fetch failed:", e.message);
  }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
