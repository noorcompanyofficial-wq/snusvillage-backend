// One-off: turn OFF the 10% welcome promo popup and deactivate the
// WELCOME10 discount code, per Hai's instruction (3 Dec 2026).
// Scans every collection for the settings flag so it works wherever
// storeSettings lives. Results emailed to snusvillage@gmail.com.
require("dotenv").config();
const mongoose = require("mongoose");
const lines = [];
const log = (...a) => { const s = a.join(" "); lines.push(s); console.log(s); };

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) { log("NO MONGO URI IN ENV"); return; }
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  log("Connected to DB:", db.databaseName);

  const cols = await db.listCollections().toArray();
  for (const c of cols) {
    const col = db.collection(c.name);
    // 1) settings flag
    const flagged = await col.countDocuments({ promoPopupEnabled: { $exists: true } });
    if (flagged) {
      const before = await col.find({ promoPopupEnabled: { $exists: true } }).project({ promoPopupEnabled: 1 }).toArray();
      log(`[${c.name}] promoPopupEnabled docs: ${flagged}, values before: ${JSON.stringify(before.map(d => d.promoPopupEnabled))}`);
      const r = await col.updateMany({ promoPopupEnabled: { $exists: true } }, { $set: { promoPopupEnabled: false } });
      log(`[${c.name}] set promoPopupEnabled=false on ${r.modifiedCount} doc(s)`);
    }
    // 2) WELCOME10 discount
    const codes = await col.countDocuments({ code: "WELCOME10" });
    if (codes) {
      const docs = await col.find({ code: "WELCOME10" }).toArray();
      for (const d of docs) {
        log(`[${c.name}] WELCOME10 doc: ${JSON.stringify({ _id: d._id, code: d.code, type: d.type, value: d.value, percentage: d.percentage, discountPercentage: d.discountPercentage, active: d.active, isActive: d.isActive, enabled: d.enabled })}`);
        const set = {};
        if ("active" in d) set.active = false;
        if ("isActive" in d) set.isActive = false;
        if ("enabled" in d) set.enabled = false;
        if (Object.keys(set).length) {
          await col.updateOne({ _id: d._id }, { $set: set });
          log(`[${c.name}] WELCOME10 deactivated: ${JSON.stringify(set)}`);
        } else {
          log(`[${c.name}] WELCOME10 has no active/isActive/enabled field to switch off — manual check needed`);
        }
      }
    }
  }
  log("Done.");
}

main()
  .catch(e => log("ERROR:", e.message))
  .finally(async () => {
    try {
      const transporter = require("./config/mailer");
      await transporter.sendMail({
        from: "Snus Village Website <hello@snusvillage.com>",
        to: "snusvillage@gmail.com",
        subject: "Popup-off job results — WELCOME10 / promoPopupEnabled",
        text: lines.join("\n"),
      });
      console.log("Results emailed.");
    } catch (e) { console.log("Email failed:", e.message); }
    await mongoose.disconnect();
    process.exit(0);
  });
