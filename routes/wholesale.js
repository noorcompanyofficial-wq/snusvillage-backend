const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const router = express.Router();
const Trader = require("../models/Trader");
const Product = require("../models/Products");
const WholesaleApplication = require("../models/WholesaleApplication");
const { BRAND_ORDER, sortBrands } = require("../utils/brandOrder");
const transporter = require("../config/mailer");
const { wholesaleLimiter } = require("../middleware/rateLimit");
const { asText, isEmail, isUkPhone, isHttpUrl, honeypotTripped } = require("../utils/publicForm");

const BUSINESS_TYPES = [
  "Retail store",
  "Convenience store",
  "Vape shop",
  "Online retailer",
  "Distributor",
  "Other trader",
];
const MONTHLY_VOLUMES = ["Under 50 units", "50 to 200 units", "200 to 500 units", "500 units or more"];
const BRAND_LOGOS = {
  "WHITE FOX": "white-fox.png",
  "NORDIC SPIRIT": "nordic-spirit.svg",
  CUBA: "cuba.png",
  ICEBERG: "iceberg.png",
  GARANT: "garant.png",
  KILLA: "killa.png",
  "77": "77.png",
  VELO: "velo.png",
  RUSH: "rush.png",
  SIBERIA: "siberia.png",
  PABLO: "pablo.png",
  "NIC NAC": "nic-nac.png",
  UBBS: "ubbs.png",
  HIT: "hit.png",
  SUAVE: "suave.png",
  "KI VILLAGE": "ki.png",
  IGNITE: "ignite.png",
};

function asList(value) {
  const raw = Array.isArray(value) ? value : value ? [value] : [];
  return raw.map((item) => asText(item, 40)).filter(Boolean).slice(0, 30);
}

router.get("/", async (req, res) => {
  let trader = req.session.trader || null;

  if (trader?._id && mongoose.connection.readyState === 1) {
    const freshTrader = await Trader.findById(trader._id);

    if (freshTrader && freshTrader.status === "approved") {
      req.session.trader = freshTrader;
      trader = freshTrader;
    } else {
      req.session.trader = null;
      trader = null;
    }
  }

  let catalogueBrands = BRAND_ORDER.slice();
  if (mongoose.connection.readyState === 1) {
    const names = await Product.distinct("brand", { isActive: { $ne: false }, brand: { $nin: [null, ""] } });
    const found = names.map((name) => String(name || "").trim()).filter(Boolean);
    if (found.length) {
      catalogueBrands = sortBrands(found, (name) => name);
      if (!catalogueBrands.some((name) => String(name).toUpperCase() === "IGNITE")) {
        catalogueBrands.push("IGNITE");
      }
    }
  }
  const brands = catalogueBrands.map((name) => {
    const key = String(name).toUpperCase().replace(/Ü/g, "U");
    const file = BRAND_LOGOS[key];
    const folder = "chips";
    return { name: key, logo: file ? `/images/brands/${folder}/${file}` : "" };
  });

  res.render("wholesale/wholesale", {
    title: "Wholesale nicotine pouches and vapes | Snus Village London",
    description: "Trade buyers can apply for Snus Village wholesale. Genuine nicotine pouches and Ignite kits and pods from London. Trade prices on approval. 18+ only.",
    canonical: "https://www.snusvillage.com/wholesale",
    trader,
    isApprovedTrader: Boolean(trader),
    brands,
    businessTypes: BUSINESS_TYPES,
    monthlyVolumes: MONTHLY_VOLUMES,
  });
});

router.get("/register", (req, res) => {
  res.render("wholesale/register", {
    title: "Create Trader Login - SNUS VILLAGE",
  });
});

router.post("/register", async (req, res) => {
  try {
    const normalizedEmail = asText(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const confirmPassword = typeof req.body.confirmPassword === "string" ? req.body.confirmPassword : "";

    if (!isEmail(normalizedEmail) || !password || !confirmPassword) {
      req.flash("error", "Please complete all fields.");
      return res.redirect("/wholesale/register");
    }

    if (password !== confirmPassword) {
      req.flash("error", "Passwords do not match.");
      return res.redirect("/wholesale/register");
    }

    if (mongoose.connection.readyState !== 1) {
      req.flash("error", "Trader login requires MongoDB to be connected.");
      return res.redirect("/wholesale/register");
    }

    let trader = await Trader.findOne({ email: normalizedEmail });

    if (!trader) {
      const approvedApplication = await WholesaleApplication.findOne({
        email: normalizedEmail,
        status: "approved",
      });

      if (approvedApplication) {
        trader = await Trader.create({
          businessName: approvedApplication.businessName,
          contactName: approvedApplication.contactName,
          email: approvedApplication.email,
          phone: approvedApplication.phone,
          status: "approved",
        });
      }
    }

    if (!trader || trader.status !== "approved") {
      req.flash("error", "This email has not been approved for wholesale.");
      return res.redirect("/wholesale/register");
    }

    trader.password = await bcrypt.hash(password, 10);
    await trader.save();

    req.flash("success", "Trader login created. You can now log in.");
    res.redirect("/wholesale/login");
  } catch (err) {
    console.log(err);
    req.flash("error", "Unable to create trader login.");
    res.redirect("/wholesale/register");
  }
});

router.get("/login", (req, res) => {
  res.render("wholesale/login", {
    title: "Trader Login - SNUS VILLAGE",
  });
});

router.post("/login", async (req, res) => {
  try {
    const normalizedEmail = asText(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!isEmail(normalizedEmail) || !password) {
      req.flash("error", "Please enter your trader email and password.");
      return res.redirect("/wholesale/login");
    }

    if (mongoose.connection.readyState !== 1) {
      req.flash("error", "Trader login requires MongoDB to be connected.");
      return res.redirect("/wholesale/login");
    }

    const trader = await Trader.findOne({ email: normalizedEmail });

    if (!trader || trader.status !== "approved" || !trader.password) {
      req.flash("error", "Trader login not found or not set up.");
      return res.redirect("/wholesale/login");
    }

    const passwordMatches = await bcrypt.compare(password, trader.password);

    if (!passwordMatches) {
      req.flash("error", "Wrong trader credentials.");
      return res.redirect("/wholesale/login");
    }

    trader.lastLoginAt = new Date();
    trader.lastLoginIp = req.headers["x-forwarded-for"] || req.ip;
    await trader.save();

    req.session.trader = trader;
    res.redirect("/wholesale");
  } catch (err) {
    console.log(err);
    req.flash("error", "Unable to log in as trader.");
    res.redirect("/wholesale/login");
  }
});

router.get("/logout", (req, res) => {
  req.session.trader = null;
  res.redirect("/wholesale");
});

router.post("/apply", wholesaleLimiter, async (req, res) => {
  try {
    if (honeypotTripped(req.body)) {
      req.flash("success", "Wholesale enquiry submitted. We will review your trader details before access is approved.");
      return res.redirect("/wholesale");
    }

    const businessName = asText(req.body.businessName, 120);
    const contactName = asText(req.body.contactName, 80);
    const normalizedEmail = asText(req.body.email, 120).toLowerCase();
    const phone = asText(req.body.phone, 30);
    const companyNumber = asText(req.body.companyNumber, 20).replace(/\s/g, "");
    const businessType = asText(req.body.businessType, 40);
    const businessAddress = asText(req.body.businessAddress, 240);
    const monthlyVolume = asText(req.body.monthlyVolume, 40);
    const brands = asList(req.body.brands).filter((name) => {
      const key = name.toUpperCase().replace(/Ü/g, "U");
      return BRAND_ORDER.includes(key) || key === "IGNITE" || key === "KI" || key === "KI VILLAGE";
    });
    const message = asText(req.body.message, 2000);
    const tradeConfirmed = req.body.tradeConfirmed === "yes";

    if (
      businessName.length < 2 ||
      contactName.length < 2 ||
      !isEmail(normalizedEmail) ||
      !isUkPhone(phone) ||
      (businessAddress && businessAddress.length < 5) ||
      (businessType && !BUSINESS_TYPES.includes(businessType)) ||
      (monthlyVolume && !MONTHLY_VOLUMES.includes(monthlyVolume)) ||
      message.length < 2 ||
      !tradeConfirmed ||
      (companyNumber && !/^[A-Za-z0-9]{6,12}$/.test(companyNumber))
    ) {
      req.flash("error", "Please check the business email, UK phone number, and the other required fields.");
      return res.redirect("/wholesale#apply");
    }

    const applicationData = {
      businessName,
      contactName,
      email: normalizedEmail,
      phone,
      companyNumber,
      businessType: businessType || "Other trader",
      businessAddress,
      brands,
      monthlyVolume,
      tradeConfirmed: true,
      message,
      status: "pending",
    };

    if (mongoose.connection.readyState !== 1) {
      req.flash("error", "Wholesale enquiries cannot be saved right now. Please try again later.");
      return res.redirect("/wholesale");
    }

    await WholesaleApplication.findOneAndUpdate(
      { email: normalizedEmail, status: "pending" },
      applicationData,
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    );

    try {
      const mailConfig = transporter.snusMailConfig || {};
      const fromEmail = mailConfig.emailFrom || mailConfig.emailUser || process.env.EMAIL_USER;
      if (fromEmail) {
        await transporter.sendMail({
          from: `"Snus Village Website" <${fromEmail}>`,
          to: process.env.ADMIN_ORDER_EMAILS || process.env.CONTACT_EMAIL_TO || "hello@snusvillage.com",
          subject: `Wholesale application: ${businessName}`,
          text: [
            `Business: ${businessName}`,
            `Contact: ${contactName}`,
            `Email: ${normalizedEmail}`,
            `Phone: ${phone}`,
            `Address: ${businessAddress}`,
            `Type: ${businessType}`,
            `Brands: ${brands.join(", ")}`,
            `Monthly volume: ${monthlyVolume}`,
            `Message: ${message}`,
          ].join("\n"),
        });
      }
    } catch (mailError) {
      console.log("Wholesale application email failed:", mailError.message);
    }

    req.flash(
      "success",
      "Wholesale enquiry submitted. We will review your trader details before access is approved."
    );
    res.redirect("/wholesale");
  } catch (err) {
    console.log(err);
    req.flash("error", "Unable to submit wholesale enquiry right now.");
    res.redirect("/wholesale");
  }
});

module.exports = router;
