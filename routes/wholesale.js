const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const router = express.Router();
const Trader = require("../models/Trader");
const WholesaleApplication = require("../models/WholesaleApplication");
const { wholesaleLimiter } = require("../middleware/rateLimit");
const { asText, isEmail, isUkPhone, isHttpUrl, honeypotTripped } = require("../utils/publicForm");

const BUSINESS_TYPES = ["Retail store", "Online retailer", "Distributor", "Other trader"];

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

  res.render("wholesale/wholesale", {
    title: "Wholesale - SNUS VILLAGE",
    trader,
    isApprovedTrader: Boolean(trader),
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
    const website = asText(req.body.website, 200);
    const message = asText(req.body.message, 2000);

    if (
      businessName.length < 2 ||
      contactName.length < 2 ||
      !isEmail(normalizedEmail) ||
      !isUkPhone(phone) ||
      !BUSINESS_TYPES.includes(businessType) ||
      message.length < 2 ||
      !isHttpUrl(website) ||
      (companyNumber && !/^[A-Za-z0-9]{6,12}$/.test(companyNumber))
    ) {
      req.flash("error", "Please check the business email, UK phone number, and the other required fields.");
      return res.redirect("/wholesale");
    }

    const applicationData = {
      businessName,
      contactName,
      email: normalizedEmail,
      phone,
      companyNumber,
      businessType,
      website,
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
