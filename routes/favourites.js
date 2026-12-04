const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.render("favourites/favourites", {
    title: "Favourites | Snus Village",
    description: "Products saved in the Snus Village app on this device. 18+ only.",
    robots: "noindex, nofollow",
  });
});

module.exports = router;
