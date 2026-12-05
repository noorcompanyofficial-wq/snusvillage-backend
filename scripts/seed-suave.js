// Standalone runner for the Suave catalogue. The app also calls
// ensureSuaveProducts once after Mongo connects. This script is the same
// seed, for a manual run:
//   node scripts/seed-suave.js
// Idempotent: inserts missing slugs, refreshes copy and packshot, leaves
// stock alone, and does not create duplicates. Results emailed to admin.
require("dotenv").config();
const mongoose = require("mongoose");
const { ensureSuaveProducts } = require("../utils/suaveProducts");

async function main() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
  await mongoose.connect(process.env.MONGO_URI);
  const result = await ensureSuaveProducts(mongoose.connection);
  await mongoose.disconnect();

  try {
    const transporter = require("../config/mailer");
    const cfg = transporter.snusMailConfig || {};
    const fromEmail = cfg.emailFrom || cfg.emailUser || process.env.EMAIL_USER;
    await transporter.sendMail({
      from: `"Snus Village Website" <${fromEmail}>`,
      to: "snusvillage@gmail.com",
      subject: "Suave create result (website)",
      text: result.lines.join("\n"),
    });
    console.log("email sent");
  } catch (e) { console.log("email failed:", e.message); }
}

if (require.main === module) {
  main().then(() => process.exit(0)).catch((e) => { console.log("fatal:", e.message); process.exit(1); });
}

module.exports = { ensureSuaveProducts };
