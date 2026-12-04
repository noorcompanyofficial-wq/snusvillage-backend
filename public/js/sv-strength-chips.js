/* Strength chips: multi-select rows. First view is a two-row mix across the mg range. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function columnCount() {
    var w = window.innerWidth || document.documentElement.clientWidth || 1280;
    if (w <= 720) return 2;
    if (w <= 1020) return 3;
    return 4;
  }

  function evenIndexes(n, count) {
    if (n <= count) {
      var all = [];
      for (var i = 0; i < n; i++) all.push(i);
      return all;
    }
    var used = {};
    var picked = [];
    for (var i = 0; i < count; i++) {
      var idx = Math.round((i * (n - 1)) / (count - 1));
      if (!used[idx]) {
        used[idx] = 1;
        picked.push(idx);
      }
    }
    if (picked.length < count) {
      for (var j = 0; j < n && picked.length < count; j++) {
        if (!used[j]) {
          used[j] = 1;
          picked.push(j);
        }
      }
      picked.sort(function (a, b) { return a - b; });
    }
    return picked;
  }

  function layoutSample(sample) {
    var items = sample.querySelectorAll("[data-svmg-sample-item]");
    var on = {};
    evenIndexes(items.length, columnCount() * 2).forEach(function (i) { on[i] = 1; });
    for (var i = 0; i < items.length; i++) items[i].hidden = !on[i];
  }

  document.querySelectorAll("[data-svmg-root]").forEach(function (root) {
    var chips = root.querySelectorAll("[data-svmg-chip]");
    var empty = root.querySelector("[data-svmg-empty]");
    var sample = root.querySelector("[data-svmg-sample]");
    if (!chips.length) return;

    function rowFor(chip) {
      var id = chip.getAttribute("aria-controls");
      return id ? document.getElementById(id) : null;
    }

    function show(row) {
      if (!row) return;
      row._svmg = (row._svmg || 0) + 1;
      row.hidden = false;
      if (reduce) {
        row.classList.add("is-on");
        return;
      }
      row.classList.remove("is-on");
      void row.offsetWidth;
      row.classList.add("is-on");
    }

    function hide(row) {
      if (!row) return;
      var token = (row._svmg || 0) + 1;
      row._svmg = token;
      row.classList.remove("is-on");
      if (reduce || row.hidden) {
        row.hidden = true;
        return;
      }
      var finish = function () {
        if (row._svmg !== token || row.classList.contains("is-on")) return;
        row.hidden = true;
      };
      var done = function (e) {
        if (e.propertyName !== "opacity") return;
        row.removeEventListener("transitionend", done);
        finish();
      };
      row.addEventListener("transitionend", done);
      window.setTimeout(finish, 320);
    }

    function anyOn() {
      for (var i = 0; i < chips.length; i++) {
        if (chips[i].getAttribute("aria-pressed") === "true") return true;
      }
      return false;
    }

    function syncSample() {
      var still = anyOn();
      if (sample) {
        sample.hidden = still;
        if (!still) layoutSample(sample);
      }
      if (empty) empty.hidden = still || !!sample;
    }

    if (sample && !anyOn()) {
      layoutSample(sample);
      window.addEventListener("resize", function () {
        if (sample && !sample.hidden) layoutSample(sample);
      });
    }
    syncSample();

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var on = chip.getAttribute("aria-pressed") === "true";
        chip.setAttribute("aria-pressed", on ? "false" : "true");
        if (on) hide(rowFor(chip));
        else show(rowFor(chip));
        syncSample();
      });
    });
  });
})();
