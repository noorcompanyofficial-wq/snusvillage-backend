const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.render("pages/nikotin-pouches", {
    title: "Nikotin Pouches in London | Snus Village",
    description:
      "Nikotin pouches, nikotinpåsar and Nikotinbeutel at Snus Village in London. Five shops, every can £5, Pay and Collect at Edgware Road, hand delivery within 2 miles. No postal delivery. 18+.",
    canonical: "https://www.snusvillage.com/nikotin-pouches-london",
  });
});

module.exports = router;
