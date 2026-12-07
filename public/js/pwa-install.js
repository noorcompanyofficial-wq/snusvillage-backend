(function () {
  var DISMISS_KEY = "sv_pwa_install_dismissed";
  var INSTALLED_KEY = "sv_pwa_installed";
  var SITE_URL = "https://www.snusvillage.com/";
  var card = document.getElementById("svInstall");
  if (!card) return;

  var deferred = null;
  var mode = "";
  var titleEl = document.getElementById("svInstallTitle");
  var hint = document.getElementById("svInstallHint");
  var actionBtn = document.getElementById("svInstallGo");
  var closeBtn = document.getElementById("svInstallDismiss");
  var guide = document.getElementById("svInstallGuide");
  var guideClose = document.getElementById("svInstallGuideClose");
  var guideBackdrop = document.getElementById("svInstallGuideBackdrop");

  function userAgent() {
    return navigator.userAgent || "";
  }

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

  function isIos() {
    var ua = userAgent();
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function inAppBrowser() {
    return /CriOS|FxiOS|Instagram|FBAN|FBAV|FB_IAB|Snapchat|WhatsApp/i.test(userAgent());
  }

  function iosSafari() {
    var ua = userAgent();
    return isIos() && /Safari/.test(ua) && !inAppBrowser() && !/Chrome/.test(ua);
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

  function closeGuide() {
    if (!guide) return;
    guide.classList.remove("is-on");
    guide.hidden = true;
  }

  function openGuide() {
    if (!guide) return;
    guide.hidden = false;
    guide.classList.add("is-on");
  }

  function conceal() {
    card.classList.remove("is-on");
    card.hidden = true;
    closeGuide();
  }

  function setCopy(nextMode) {
    var title = "Add Snus Village to your home screen";
    var hintText = "";
    var button = "Add";
    if (nextMode === "ios") {
      hintText = "We’ll show you the three taps in Safari.";
      button = "Show me";
    } else if (nextMode === "webview") {
      title = "Open snusvillage.com in Safari to add it to your home screen";
      button = "Copy link";
    }
    if (titleEl) titleEl.textContent = title;
    if (hint) {
      hint.textContent = hintText;
      hint.hidden = !hintText;
    }
    if (actionBtn) {
      actionBtn.hidden = false;
      actionBtn.textContent = button;
    }
  }

  function reveal(nextMode) {
    var changed = mode !== nextMode || card.hidden;
    mode = nextMode;
    if (changed) setCopy(nextMode);
    card.hidden = false;
    card.classList.add("is-on");
  }

  function promptInstall() {
    if (!deferred) return;
    var prompt = deferred;
    deferred = null;
    prompt.prompt();
    prompt.userChoice
      .then(function () {
        rememberDismiss();
        conceal();
      })
      .catch(function () {
        rememberDismiss();
        conceal();
      });
  }

  function copyLink() {
    var done = function () {
      if (!actionBtn || mode !== "webview") return;
      actionBtn.textContent = "Copied";
      window.setTimeout(function () {
        if (mode === "webview" && actionBtn) actionBtn.textContent = "Copy link";
      }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SITE_URL).then(done).catch(fallback);
      return;
    }
    fallback();
    function fallback() {
      var input = document.createElement("input");
      input.value = SITE_URL;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand("copy");
      } catch (err) {
        /* leave the button label unchanged if copy is blocked */
      }
      input.remove();
      done();
    }
  }

  function onCardAction(event) {
    if (event.target && event.target.closest && event.target.closest("#svInstallDismiss")) return;
    if (mode === "ios") openGuide();
    else if (mode === "webview") copyLink();
    else if (mode === "native") promptInstall();
  }

  function consider() {
    if (standalone() || installed() || !mobile() || dismissedThisVisit()) {
      conceal();
      return;
    }
    if (!agePassed() || popupOpen()) {
      conceal();
      return;
    }
    if (inAppBrowser()) reveal("webview");
    else if (iosSafari()) reveal("ios");
    else if (deferred) reveal("native");
    else conceal();
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    if (!mobile() || standalone() || inAppBrowser()) return;
    event.preventDefault();
    deferred = event;
    consider();
  });

  window.addEventListener("appinstalled", function () {
    deferred = null;
    rememberInstalled();
    conceal();
  });

  card.addEventListener("click", onCardAction);

  if (closeBtn) {
    closeBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      rememberDismiss();
      conceal();
    });
  }

  if (guideClose) guideClose.addEventListener("click", closeGuide);
  if (guideBackdrop) guideBackdrop.addEventListener("click", closeGuide);

  window.addEventListener("resize", consider);
  window.setInterval(consider, 700);
  consider();
})();
