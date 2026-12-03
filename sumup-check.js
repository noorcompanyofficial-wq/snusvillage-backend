// One-off diagnostic v6: compare site-style checkout vs minimal checkout.
// Emails results to the admin inbox. Never logs secret values.
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

async function createCheckout(headers, merchantCode, label, extra) {
  const res = await fetch("https://api.sumup.com/v0.1/checkouts", {
    method: "POST",
    headers,
    body: JSON.stringify({
      checkout_reference: "SV-DIAG6-" + label + "-" + Date.now(),
      amount: 9.99,
      currency: "GBP",
      merchant_code: merchantCode,
      description: "Diagnostic v6 " + label,
      hosted_checkout: { enabled: true },
      ...extra,
    }),
  });
  const data = await res.json().catch(() => ({}));
  log(label, "POST status:", res.status);
  if (res.ok) {
    log(label, "hosted_url:", data.hosted_checkout_url || "");
    log(label, "status:", data.status);
  } else {
    log(label, "error:", data.message || data.detail || JSON.stringify(data).slice(0, 300));
  }
}

async function main() {
  const apiKey = process.env.SUMUP_API_KEY;
  const merchantCode = process.env.SUMUP_MERCHANT_CODE;
  const baseUrl = process.env.BASE_URL || "(not set)";
  log("BASE_URL env:", baseUrl);
  log("env_merchant_code:", merchantCode);
  if (!apiKey) { log("no api key"); return; }
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };

  const fakeOrderId = "000000000000000000000001";
  // A: exactly what the website sends (BASE_URL-based redirect + webhook return_url)
  const effectiveBase = baseUrl !== "(not set)" ? baseUrl.replace(/\/$/, "") : "https://www.snusvillage.com";
  await createCheckout(headers, merchantCode, "A-sitestyle", {
    redirect_url: `${effectiveBase}/checkout/sumup/return/${fakeOrderId}`,
    return_url: `${effectiveBase}/checkout/sumup/webhook`,
  });
  // B: minimal — no redirect_url, no return_url
  await createCheckout(headers, merchantCode, "B-minimal", {});
  // C: redirect to the real public site, no return_url
  await createCheckout(headers, merchantCode, "C-realredirect", {
    redirect_url: `https://www.snusvillage.com/checkout/sumup/return/${fakeOrderId}`,
  });

  try {
    const transporter = require("./config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "SumUp diagnostic v6 result (website refurb)",
      text: lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
