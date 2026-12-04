(function () {
  document.querySelectorAll(".nav-mega-item").forEach(function (item) {
    var link = item.querySelector(":scope > a");
    if (!link || link.dataset.svAccordion) return;
    link.dataset.svAccordion = "1";
    link.addEventListener("click", function (event) {
      if (window.innerWidth > 900) return;
      event.preventDefault();
      var open = item.classList.contains("is-open");
      document.querySelectorAll(".nav-mega-item.is-open").forEach(function (other) {
        if (other !== item) {
          other.classList.remove("is-open");
          var otherLink = other.querySelector(":scope > a");
          if (otherLink) otherLink.setAttribute("aria-expanded", "false");
        }
      });
      item.classList.toggle("is-open", !open);
      link.setAttribute("aria-expanded", open ? "false" : "true");
    });
  });

  var age = document.getElementById("ageModal");
  var cookies = document.getElementById("cookieBanner");
  function ageOpen() {
    if (!age) return false;
    return age.classList.contains("is-visible") && age.getAttribute("aria-hidden") !== "true";
  }
  function syncCookies() {
    if (!cookies) return;
    if (localStorage.getItem("cookiesChoice") || ageOpen()) cookies.style.display = "none";
    else cookies.style.display = "";
  }
  syncCookies();
  if (age && window.MutationObserver) {
    new MutationObserver(syncCookies).observe(age, { attributes: true, attributeFilter: ["class", "aria-hidden"] });
  }
})();
