const express = require("express");
const router = express.Router();
const { aboutGraph, SHOPS, COMPANY } = require("../utils/siteFacts");

router.get("/", (req, res) => {
  res.render("about/about", {
    title: "About Snus Village | London Nicotine Pouch Specialist",
    description:
      "Snus Village is the official London home of White Fox and Siberia. Five shops, genuine tobacco-free nicotine pouches, hand delivery near Edgware Road, and Pay and Collect at Edgware Road.",
    canonical: "https://www.snusvillage.com/about",
    pageGraph: aboutGraph(),
    shops: SHOPS,
    company: COMPANY,
  });
});

module.exports = router;
