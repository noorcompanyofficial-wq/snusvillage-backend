(function () {
  var badge = document.querySelector("[data-sv-tab-count]");
  var source = document.getElementById("svCartCount");
  var live = false;
  var tracking = null;
  var navigatedAt = 0;
  var MOVE = 12;

  function paint(n) {
    if (!badge) return;
    var count = Number(n) || 0;
    badge.textContent = count > 99 ? "99+" : String(count);
    if (count > 0) badge.removeAttribute("hidden");
    else badge.setAttribute("hidden", "");
  }

  if (badge && source) {
    new MutationObserver(function () {
      live = true;
      paint(parseInt(source.textContent, 10) || 0);
    }).observe(source, {
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  if (badge) {
    fetch("/cart/items", { headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (live || !data || !Array.isArray(data.items)) return;
        var total = data.items.reduce(function (sum, item) {
          return sum + (Number(item.quantity) || 0);
        }, 0);
        paint(total);
      })
      .catch(function () {});
  }

  if (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  ) {
    document.documentElement.classList.add("sv-standalone");
  }

  function modalOpen() {
    var gate = document.getElementById("ageModal");
    if (gate && gate.classList.contains("is-visible")) return true;
    if (document.body.classList.contains("age-modal-open")) return true;
    if (document.querySelector(".sv-drawer.is-open, .cart.active, .filter-panel.open, .sv-guide.is-on")) return true;
    return false;
  }

  function linkAt(x, y) {
    var bar = document.querySelector(".sv-tabbar");
    if (!bar) return null;
    var rect = bar.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
    var links = bar.querySelectorAll("a[href]");
    if (!links.length) return null;
    var index = Math.floor(((x - rect.left) / rect.width) * links.length);
    if (index < 0) index = 0;
    if (index >= links.length) index = links.length - 1;
    return links[index];
  }

  function go(href) {
    if (!href || href.charAt(0) !== "/") return false;
    var path = href.split("?")[0];
    if (path === location.pathname) return false;
    var now = Date.now();
    if (now - navigatedAt < 800) return false;
    navigatedAt = now;
    location.assign(href);
    return true;
  }

  document.addEventListener(
    "touchstart",
    function (event) {
      var point = event.touches && event.touches[0];
      if (!point || modalOpen()) {
        tracking = null;
        return;
      }
      var link = linkAt(point.clientX, point.clientY);
      tracking = link
        ? { x: point.clientX, y: point.clientY, href: link.getAttribute("href"), moved: false }
        : null;
    },
    { capture: true, passive: true }
  );

  document.addEventListener(
    "touchmove",
    function (event) {
      if (!tracking) return;
      var point = event.touches && event.touches[0];
      if (!point) return;
      var dx = point.clientX - tracking.x;
      var dy = point.clientY - tracking.y;
      if (dx * dx + dy * dy > MOVE * MOVE) tracking.moved = true;
    },
    { capture: true, passive: true }
  );

  document.addEventListener(
    "touchend",
    function (event) {
      var tap = tracking;
      tracking = null;
      if (!tap || tap.moved || modalOpen()) return;
      var point = event.changedTouches && event.changedTouches[0];
      if (point && !linkAt(point.clientX, point.clientY) && !linkAt(tap.x, tap.y)) return;
      if (!go(tap.href)) return;
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true, passive: false }
  );

  document.addEventListener(
    "click",
    function (event) {
      if (Date.now() - navigatedAt < 800) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (modalOpen()) return;
      var link = linkAt(event.clientX, event.clientY);
      if (!link) return;
      if (event.target && event.target.closest && event.target.closest(".sv-tabbar a") === link) return;
      if (!go(link.getAttribute("href"))) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true
  );
})();
