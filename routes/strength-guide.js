const express = require("express");

const router = express.Router();

// Ranges and short labels already used on product pages, the shop filters,
// and the header strength menu. No extra claims.
const LEVELS = [
  {
    name: "Low",
    productLabel: "Light",
    range: "Under 6mg",
    note: "Lighter strength options",
    shop: "/shop?strength=LOW",
  },
  {
    name: "Medium",
    productLabel: "Medium",
    range: "6–12mg",
    note: "Balanced everyday strength",
    shop: "/shop?strength=MEDIUM",
  },
  {
    name: "Strong",
    productLabel: "Strong",
    range: "12–20mg",
    note: "Popular stronger products",
    shop: "/shop?strength=STRONG",
  },
  {
    name: "X-Strong",
    productLabel: "X-Strong",
    range: "20–30mg",
    note: "Extra strong range",
    shop: "/shop?strength=X-STRONG",
  },
  {
    name: "Extreme",
    productLabel: "Extreme",
    range: "30mg+",
    note: "For experienced adult users",
    shop: "/shop?strength=EXTREME",
  },
];

router.get("/", (req, res) => {
  res.render("strength-guide", {
    title: "Nicotine Strength Guide | Snus Village",
    description:
      "Strength levels used on Snus Village product pages: Low (under 6mg), Medium (6–12mg), Strong (12–20mg), X-Strong (20–30mg) and Extreme (30mg+).",
    levels: LEVELS,
  });
});

module.exports = router;
