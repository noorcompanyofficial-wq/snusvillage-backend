(function () {
  var badge = document.querySelector("[data-sv-tab-count]");
  if (!badge) return;

  var source = document.getElementById("svCartCount");
  var live = false;

  function paint(n) {
    var count = Number(n) || 0;
    badge.textContent = count > 99 ? "99+" : String(count);
    if (count > 0) badge.removeAttribute("hidden");
    else badge.setAttribute("hidden", "");
  }

  if (source) {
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

  if (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  ) {
    document.documentElement.classList.add("sv-standalone");
  }
})();
