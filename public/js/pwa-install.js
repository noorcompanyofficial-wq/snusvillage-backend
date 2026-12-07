(function () {
  var DISMISS_KEY = "sv_pwa_install_dismissed";
  var INSTALLED_KEY = "sv_pwa_installed";
  var card = document.getElementById("svInstall");
  if (!card) return;

  var deferred = null;
  var addBtn = document.getElementById("svInstallGo");
  var closeBtn = document.getElementById("svInstallDismiss");
  var sheet = document.getElementById("svInstallSheet");

  function standalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }

  function mobile() {
    return window.matchMedia("(max-width: 820px)").matches;
  }

  function iosDevice() {
    var ua = navigator.userAgent || "";
    return (
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );
  }

  function installed() {
    try {
      return localStorage.getItem(INSTALLED_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function dismissedThisVisit() {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function agePassed() {
    var gate = document.getElementById("ageModal");
    if (gate && gate.classList.contains("is-visible")) return false;
    if (document.body.classList.contains("age-modal-open")) return false;
    try {
      var raw = localStorage.getItem("sv_age_verified");
      if (!raw) return !gate;
      var data = JSON.parse(raw);
      return data.verified === true && Date.now() < data.expires;
    } catch (err) {
      return false;
    }
  }

  function visible(el) {
    if (!el) return false;
    if (el.hidden) return false;
    var style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function popupOpen() {
    var gate = document.getElementById("ageModal");
    if (gate && gate.classList.contains("is-visible")) return true;
    var promo = document.getElementById("promoPopup");
    if (promo && promo.classList.contains("is-visible") && !promo.hidden) return true;
    if (visible(document.getElementById("cookieBanner"))) return true;
    if (document.querySelector(".sv-wa-panel.open")) return true;
    if (document.querySelector(".sv-drawer.is-open, .cart.active, .filter-panel.open, .sv33-m__panel.is-on")) {
      return true;
    }
    return false;
  }

  function rememberDismiss() {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch (err) {
      /* private mode */
    }
  }

  function rememberInstalled() {
    try {
      localStorage.setItem(INSTALLED_KEY, "1");
    } catch (err) {
      /* private mode */
    }
  }

  function conceal() {
    card.classList.remove("is-on");
    card.hidden = true;
  }

  function closeSheet() {
    if (!sheet) return;
    sheet.hidden = true;
    sheet.classList.remove("is-on");
  }

  function openSheet() {
    if (!sheet || standalone()) return;
    sheet.hidden = false;
    sheet.classList.add("is-on");
    var done = sheet.querySelector(".sv-install-sheet__done");
    if (done) done.focus();
  }

  function reveal(mode) {
    card.dataset.mode = mode;
    if (addBtn) {
      addBtn.hidden = false;
      addBtn.setAttribute("aria-label", "Add to Home Screen");
    }
    card.hidden = false;
    card.classList.add("is-on");
  }

  function consider() {
    if (standalone() || installed() || !mobile() || dismissedThisVisit()) {
      if (standalone() || installed()) closeSheet();
      conceal();
      return;
    }
    if (!agePassed() || popupOpen()) {
      conceal();
      return;
    }
    if (iosDevice()) reveal("ios");
    else if (deferred) reveal("native");
    else conceal();
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    if (standalone()) return;
    event.preventDefault();
    deferred = event;
    consider();
  });

  window.addEventListener("appinstalled", function () {
    deferred = null;
    rememberInstalled();
    conceal();
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", function () {
      rememberDismiss();
      conceal();
    });
  }

  if (sheet) {
    sheet.addEventListener("click", function (event) {
      if (event.target.closest("[data-sv-install-close]")) closeSheet();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeSheet();
  });

  if (addBtn) {
    addBtn.addEventListener("click", function () {
      if (standalone()) {
        conceal();
        return;
      }
      if (card.dataset.mode === "ios" || iosDevice()) {
        openSheet();
        return;
      }
      if (!deferred || typeof deferred.prompt !== "function") return;
      var promptEvent = deferred;
      deferred = null;
      try {
        Promise.resolve(promptEvent.prompt()).catch(function () {
          deferred = promptEvent;
        });
      } catch (err) {
        deferred = promptEvent;
        return;
      }
      Promise.resolve(promptEvent.userChoice)
        .then(function () {
          rememberDismiss();
          conceal();
          closeSheet();
        })
        .catch(function () {
          deferred = promptEvent;
        });
    });
  }

  window.addEventListener("resize", consider);
  window.setInterval(consider, 700);
  consider();
})();
