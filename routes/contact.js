const express = require("express");
const router = express.Router();
const Contact = require("../models/contact");
const Joi = require("joi");
const axios = require("axios");
const mongoose = require("mongoose");

const { contactLimiter } = require("../middleware/rateLimit");
const { sendEmail } = require("../utils/mailer");
const transporter = require("../config/mailer");
const { asText, isEmail, isUkPhone, honeypotTripped } = require("../utils/publicForm");

const captchaEnabled = () => Boolean(process.env.RECAPTCHA_SITE && process.env.RECAPTCHA_SECRET);

const schema = Joi.object({
  name: Joi.string().trim().min(1).max(80).required(),
  email: Joi.string().trim().email().max(120).required(),
  phone: Joi.string().trim().max(30).allow(""),
  subject: Joi.string().trim().min(1).max(120).required(),
  message: Joi.string().trim().min(1).max(4000).required(),
});

// GET
router.get("/", (req, res) => {
  res.render("contact/contact", {
    title: "Contact Snus Village | Customer Service London",
    description:
      "Contact Snus Village customer service for nicotine pouch order support, delivery questions, age verification and London store enquiries.",
    canonical: "https://www.snusvillage.com/contact",
    query: req.query,
    siteKey: process.env.RECAPTCHA_SITE || "",
    captchaEnabled: captchaEnabled(),
  });
});

// POST
router.post("/", contactLimiter, async (req, res) => {
  try {
    if (honeypotTripped(req.body)) {
      return res.redirect("/contact?success=1");
    }

    const payload = {
      name: asText(req.body.name, 80),
      email: asText(req.body.email, 120).toLowerCase(),
      phone: asText(req.body.phone, 30),
      subject: asText(req.body.subject, 120),
      message: asText(req.body.message, 4000),
    };

    const { error, value } = schema.validate(payload);
    if (error || (value.phone && !isUkPhone(value.phone)) || !isEmail(value.email)) {
      return res.redirect("/contact?error=validation");
    }

    // recaptcha
    if (captchaEnabled()) {
      if (!req.body.token) {
        return res.redirect("/contact?error=captcha");
      }

      const verify = await axios.post("https://www.google.com/recaptcha/api/siteverify", null, {
        params: {
          secret: process.env.RECAPTCHA_SECRET,
          response: req.body.token,
        },
      });

      if (!verify.data.success) {
        return res.redirect("/contact?error=captcha");
      }
    }

    if (mongoose.connection.readyState !== 1) {
      return res.redirect("/contact?error=database");
    }

    const newMessage = await Contact.create(value);

    // send email
    try {
      await sendEmail(newMessage);
    } catch (mailError) {
      console.log("Contact email failed:", mailError.message);
    }

    res.redirect("/contact?success=1");
  } catch (err) {
    console.log(err);
    res.redirect("/contact?error=server");
  }
});

// POST /contact/direct — direct message from the website chat panel (JSON).
// Customer leaves their phone number; the shop replies on WhatsApp.
router.post("/direct", contactLimiter, async (req, res) => {
  try {
    const name = asText(req.body.name, 80);
    const phone = asText(req.body.phone, 30);
    const message = asText(req.body.message, 2000);

    if (!isUkPhone(phone) || message.length < 1) {
      return res.status(400).json({ ok: false, message: "Please add a UK phone number and a message." });
    }

    const doc = {
      name: name || "Website visitor",
      email: "no-email@snusvillage.com",
      phone,
      subject: "Website direct message — reply on WhatsApp",
      message,
    };

    if (mongoose.connection.readyState === 1) {
      await Contact.create(doc).catch((e) => console.log("Direct message save failed:", e.message));
    }

    try {
      const mailConfig = transporter.snusMailConfig || {};
      const fromEmail = mailConfig.emailFrom || mailConfig.emailUser || process.env.EMAIL_USER;
      await transporter.sendMail({
        from: `"Snus Village Website" <${fromEmail}>`,
        to: process.env.DIRECT_MESSAGE_EMAIL || "snusvillage@gmail.com",
        subject: doc.subject,
        html: `
      <h3>New website direct message</h3>
      <p><b>Name:</b> ${doc.name}</p>
      <p><b>Phone:</b> ${doc.phone}</p>
      <p><b>Message:</b> ${doc.message}</p>
      <p>Reply to this customer on WhatsApp.</p>
    `,
      });
    } catch (mailError) {
      console.log("Direct message email failed:", mailError.message);
      return res.status(502).json({ ok: false, message: "Could not send just now — please try WhatsApp instead." });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ ok: false, message: "Something went wrong — please try WhatsApp instead." });
  }
});

module.exports = router;
