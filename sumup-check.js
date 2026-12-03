// One-off diagnostic v2: check SumUp config + the test checkout from 3 Dec 2026.
// Emails the results (booleans/status only — never secret values) to the admin inbox.
const CHECKOUT_ID = "c-9f557994-bbf8-4dac-a436-17d273f186ed";
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

async function main() {
  const apiKey = process.env.SUMUP_API_KEY;
  const merchantCode = process.env.SUMUP_MERCHANT_CODE;
  log("hasApiKey:", Boolean(apiKey));
  log("hasMerchantCode:", Boolean(merchantCode));
  log("hasPublicKey:", Boolean(process.env.SUMUP_PUBLIC_KEY));

  if (apiKey) {
    const headers = { Authorization: `Bearer ${apiKey}` };
    try {
      const meRes = await fetch("https://api.sumup.com/v0.1/me", { headers });
      log("GET /me status:", meRes.status);
      const me = await meRes.json().catch(() => ({}));
      if (meRes.ok) {
        log("me_top_level_keys:", Object.keys(me).join(","));
        const found = [];
        (function scan(obj, path) {
          if (!obj || typeof obj !== "object") return;
          for (const [k, v] of Object.entries(obj)) {
            if (/merchant/i.test(k) && typeof v === "string") found.push(path + k + "=" + v);
            if (typeof v === "object") scan(v, path + k + ".");
          }
        })(me, "");
        log("merchant_fields:", found.join(" | ") || "none");
        log("account_type:", me.account && me.account.type);
      } else {
        log("me error:", me.message || me.detail || JSON.stringify(me).slice(0, 200));
      }
    } catch (e) { log("me fetch failed:", e.message); }

    try {
      const coRes = await fetch(`https://api.sumup.com/v0.1/checkouts/${CHECKOUT_ID}`, { headers });
      log("GET checkout status:", coRes.status);
      const co = await coRes.json().catch(() => ({}));
      if (coRes.ok) {
        log("checkout.status:", co.status);
        log("checkout.amount:", co.amount, co.currency);
        log("checkout.has_hosted_url:", Boolean(co.hosted_checkout_url));
        log("checkout.date:", co.date);
        log("checkout.valid_until:", co.valid_until);
      } else {
        log("checkout error:", co.message || co.detail || JSON.stringify(co).slice(0, 200));
      }
    } catch (e) { log("checkout fetch failed:", e.message); }
  }

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "SumUp diagnostic result (website refurb)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) {
    console.log("email failed:", e.message);
  }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
