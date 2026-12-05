(function () {
  var KEY = "sv_pwa_install_dismissed";
  var DISMISS_MS = 14 * 24 * 60 * 60 * 1000;
  var card = document.getElementById("svInstall");
  if (!card) return;

  var deferred = null;
  var hint = document.getElementById("svInstallHint");
  var addBtn = document.getElementById("svInstallGo");
  var closeBtn = document.getElementById("svInstallDismiss");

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

  function iosSafari() {
    var ua = navigator.userAgent || "";
    var iOS =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/.test(ua);
    return iOS && safari;
  }

  function dismissed() {
    try {
      var at = Number(localStorage.getItem(KEY) || 0);
      return at > 0 && Date.now() - at < DISMISS_MS;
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

  function remember() {
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch (err) {
      /* private mode */
    }
  }

  function conceal() {
    card.classList.remove("is-on");
    card.hidden = true;
  }

  function reveal(mode) {
    if (hint) hint.hidden = mode !== "ios";
    if (addBtn) addBtn.hidden = mode !== "native";
    card.hidden = false;
    card.classList.add("is-on");
  }

  function consider() {
    if (standalone() || !mobile() || dismissed()) {
      conceal();
      return;
    }
    if (!agePassed() || popupOpen()) {
      conceal();
      return;
    }
    if (deferred) reveal("native");
    else if (iosSafari()) reveal("ios");
    else conceal();
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    if (!mobile() || standalone()) return;
    event.preventDefault();
    deferred = event;
    consider();
  });

  window.addEventListener("appinstalled", function () {
    deferred = null;
    remember();
    conceal();
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", function () {
      remember();
      conceal();
    });
  }

  if (addBtn) {
    addBtn.addEventListener("click", function () {
      if (!deferred) return;
      var prompt = deferred;
      deferred = null;
      prompt.prompt();
      prompt.userChoice.then(function () {
        remember();
        conceal();
      }).catch(function () {
        remember();
        conceal();
      });
    });
  }

  window.addEventListener("resize", consider);
  window.setInterval(consider, 700);
  consider();
})();
