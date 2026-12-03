// One-off diagnostic v5: fresh hosted checkout + account profile scan.
// Emails results (status only — never secret values) to the admin inbox.
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

async function main() {
  const apiKey = process.env.SUMUP_API_KEY;
  const merchantCode = process.env.SUMUP_MERCHANT_CODE;
  log("env_merchant_code:", merchantCode);
  if (!apiKey) { log("no api key"); return; }
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };

  try {
    const meRes = await fetch("https://api.sumup.com/v0.1/me", { headers });
    const me = await meRes.json().catch(() => ({}));
    log("GET /me status:", meRes.status);
    if (meRes.ok) {
      const mp = me.merchant_profile || {};
      log("merchant_profile keys:", Object.keys(mp).join(","));
      for (const [k, v] of Object.entries(mp)) {
        if (typeof v !== "object") log("mp." + k + ":", String(v));
      }
      log("details_submitted:", me.details_submitted);
      log("account keys:", Object.keys(me.account || {}).join(","));
      for (const [k, v] of Object.entries(me.account || {})) {
        if (typeof v !== "object") log("account." + k + ":", String(v));
      }
    }
  } catch (e) { log("me fetch failed:", e.message); }

  // Fresh hosted checkout, same shape as the website creates
  try {
    const ref = "SV-DIAG-" + Date.now();
    const res = await fetch("https://api.sumup.com/v0.1/checkouts", {
      method: "POST",
      headers,
      body: JSON.stringify({
        checkout_reference: ref,
        amount: 9.99,
        currency: "GBP",
        merchant_code: merchantCode,
        description: "Diagnostic test checkout (not a real order)",
        redirect_url: "https://www.snusvillage.com/checkout/sumup/return/diag",
        return_url: "https://www.snusvillage.com/checkout/sumup/webhook",
        hosted_checkout: { enabled: true },
      }),
    });
    const data = await res.json().catch(() => ({}));
    log("POST checkout status:", res.status);
    if (res.ok) {
      log("checkout.id:", data.id);
      log("checkout.status:", data.status);
      log("checkout.has_hosted_url:", Boolean(data.hosted_checkout_url));
      log("checkout.hosted_url:", data.hosted_checkout_url || "");
      log("checkout.valid_until:", data.valid_until);
      // Read it back
      const get = await fetch(`https://api.sumup.com/v0.1/checkouts/${data.id}`, { headers });
      const got = await get.json().catch(() => ({}));
      log("GET checkout status:", get.status, "-> status field:", got.status);
    } else {
      log("checkout error:", data.message || data.detail || JSON.stringify(data).slice(0, 300));
    }
  } catch (e) { log("checkout create failed:", e.message); }

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "SumUp diagnostic v5 result (website refurb)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
