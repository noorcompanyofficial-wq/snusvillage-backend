const express = require("express");

const router = express.Router();

// Same four bands as the strength picker, cards and shop filters.
const LEVELS = [
  {
    name: "Light",
    productLabel: "Light",
    range: "Up to 6mg",
    note: "Lighter strength options",
    shop: "/shop?strength=light",
  },
  {
    name: "Normal",
    productLabel: "Normal",
    range: "Over 6mg and under 12mg",
    note: "Everyday strength",
    shop: "/shop?strength=normal",
  },
  {
    name: "Strong",
    productLabel: "Strong",
    range: "12–20mg",
    note: "Popular stronger products",
    shop: "/shop?strength=strong",
  },
  {
    name: "Extra strong",
    productLabel: "Extra strong",
    range: "Over 20mg",
    note: "For experienced adult users",
    shop: "/shop?strength=extra",
  },
];

router.get("/", (req, res) => {
  res.render("strength-guide", {
    title: "Nicotine Strength Guide | Snus Village",
    description:
      "Strength levels used on Snus Village: Light (up to 6mg), Normal (over 6mg and under 12mg), Strong (12–20mg) and Extra strong (over 20mg).",
    levels: LEVELS,
  });
});

module.exports = router;
