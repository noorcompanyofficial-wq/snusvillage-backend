/* Strength chips: multi-select rows. Initial selection is rendered in the page. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-svmg-root]").forEach(function (root) {
    var chips = root.querySelectorAll("[data-svmg-chip]");
    var empty = root.querySelector("[data-svmg-empty]");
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

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var on = chip.getAttribute("aria-pressed") === "true";
        chip.setAttribute("aria-pressed", on ? "false" : "true");
        if (on) hide(rowFor(chip));
        else show(rowFor(chip));
        if (empty) empty.hidden = anyOn();
      });
    });
  });
})();
