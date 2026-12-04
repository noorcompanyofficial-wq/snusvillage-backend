/* Compact strength picker. It presses the existing mg chips, so the rows stay the same. */
(function () {
  var LEVELS = [
    { id: "light", label: "Light", color: "#22c55e", test: function (n) { return n <= 6; } },
    { id: "normal", label: "Normal", color: "#3b82f6", test: function (n) { return n > 6 && n < 12; } },
    { id: "strong", label: "Strong", color: "#f59e0b", test: function (n) { return n >= 12 && n <= 20; } },
    { id: "extra", label: "Extra strong", color: "#ef4444", test: function (n) { return n > 20; } },
  ];

  function mgOf(chip) {
    var raw = String(chip.textContent || "").toLowerCase().replace(/mg/g, "").trim().replace(",", ".");
    var n = Number(raw);
    return Number.isFinite(n) && raw !== "" ? n : null;
  }

  function labelOf(n) {
    var text = String(n);
    if (text.indexOf(".") >= 0) text = text.replace(/0+$/, "").replace(/\.$/, "");
    return text;
  }

  function parseQuery(value) {
    var raw = String(value || "").toLowerCase().replace(/\s+/g, "").replace(/mg$/, "").replace(",", ".");
    if (!raw || !/^\d+(\.\d+)?$/.test(raw)) return { raw: raw, n: null };
    return { raw: raw, n: Number(raw) };
  }

  function sameMg(a, b) {
    return Math.abs(a - b) < 0.001;
  }

  document.querySelectorAll("[data-svmg-root]").forEach(function (root) {
    if (root.querySelector("[data-svp]")) return;
    var chips = [].slice.call(root.querySelectorAll("[data-svmg-chip]"));
    var numeric = chips.filter(function (chip) { return mgOf(chip) != null; });
    if (!numeric.length) return;

    var options = numeric.map(function (chip) {
      var n = mgOf(chip);
      return { chip: chip, mg: n, label: labelOf(n) };
    }).sort(function (a, b) { return a.mg - b.mg; });

    var exact = [];
    var box = document.createElement("div");
    box.className = "svp";
    box.setAttribute("data-svp", "");
    box.innerHTML =
      '<div class="svp__row">' +
        '<div class="svp__levels" role="group" aria-label="Strength level"></div>' +
        '<div class="svp__search">' +
          '<input class="svp__input" data-svp-input type="text" inputmode="decimal" autocomplete="off" placeholder="Exact mg\u2026" aria-label="Exact mg" aria-expanded="false" aria-autocomplete="list">' +
          '<ul class="svp__list" data-svp-list hidden role="listbox"></ul>' +
        "</div>" +
      "</div>" +
      '<div class="svp__tags" data-svp-tags hidden></div>';

    var hint = root.querySelector(".sv33-hint, .svb-hint");
    var src = root.querySelector(".svp-src");
    if (hint) hint.insertAdjacentElement("afterend", box);
    else if (src) src.insertAdjacentElement("beforebegin", box);
    else root.insertBefore(box, root.firstChild);

    var levelsEl = box.querySelector(".svp__levels");
    var input = box.querySelector("[data-svp-input]");
    var list = box.querySelector("[data-svp-list]");
    var tags = box.querySelector("[data-svp-tags]");
    var active = -1;
    var timer = 0;
    var buttons = {};

    LEVELS.forEach(function (level) {
      var count = options.filter(function (item) { return level.test(item.mg); }).length;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "svp__lvl";
      btn.setAttribute("data-svp-level", level.id);
      btn.style.setProperty("--c", level.color);
      btn.textContent = level.label;
      btn.setAttribute("aria-pressed", "false");
      if (!count) btn.disabled = true;
      levelsEl.appendChild(btn);
      buttons[level.id] = btn;
    });

    function pressed(chip) {
      return chip.getAttribute("aria-pressed") === "true";
    }

    function setChip(chip, on) {
      if (pressed(chip) === on) return;
      chip.click();
    }

    function inLevel(level, item) {
      return level.test(item.mg);
    }

    function syncLevels() {
      LEVELS.forEach(function (level) {
        var mine = options.filter(function (item) { return inLevel(level, item); });
        var on = mine.length > 0 && mine.every(function (item) { return pressed(item.chip); });
        buttons[level.id].setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function renderTags() {
      tags.innerHTML = "";
      if (!exact.length) {
        tags.hidden = true;
        return;
      }
      tags.hidden = false;
      exact.forEach(function (item) {
        var tag = document.createElement("button");
        tag.type = "button";
        tag.className = "svp__tag";
        tag.textContent = item.label + " mg \u00d7";
        tag.setAttribute("aria-label", "Remove " + item.label + " mg");
        tag.addEventListener("click", function () {
          exact = exact.filter(function (one) { return one !== item; });
          setChip(item.chip, false);
          renderTags();
          syncLevels();
        });
        tags.appendChild(tag);
      });
      var clear = document.createElement("button");
      clear.type = "button";
      clear.className = "svp__clear";
      clear.textContent = "Clear";
      clear.addEventListener("click", function () {
        exact.slice().forEach(function (item) { setChip(item.chip, false); });
        exact = [];
        renderTags();
        syncLevels();
      });
      tags.appendChild(clear);
    }

    function choose(item) {
      if (!item) return;
      setChip(item.chip, true);
      if (exact.indexOf(item) === -1) exact.push(item);
      exact.sort(function (a, b) { return a.mg - b.mg; });
      renderTags();
      syncLevels();
      input.value = "";
      closeList();
    }

    function matches(item, parsed) {
      if (!parsed.raw) return false;
      return item.label.indexOf(parsed.raw) === 0 || String(item.mg).indexOf(parsed.raw) === 0;
    }

    function exactItem(parsed) {
      if (parsed.n == null) return null;
      for (var i = 0; i < options.length; i++) {
        if (sameMg(options[i].mg, parsed.n) && (options[i].label === parsed.raw || String(options[i].mg) === parsed.raw)) return options[i];
      }
      for (var j = 0; j < options.length; j++) {
        if (sameMg(options[j].mg, parsed.n) && options[j].label === labelOf(parsed.n)) return options[j];
      }
      return null;
    }

    function closeList() {
      list.hidden = true;
      list.innerHTML = "";
      input.setAttribute("aria-expanded", "false");
      active = -1;
    }

    function paintList(items) {
      list.innerHTML = "";
      if (!items.length) {
        closeList();
        return;
      }
      items.slice(0, 8).forEach(function (item, index) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("role", "option");
        btn.textContent = item.label + " mg";
        if (index === active) btn.className = "is-on";
        btn.addEventListener("mousedown", function (event) { event.preventDefault(); });
        btn.addEventListener("click", function () { choose(item); });
        li.appendChild(btn);
        list.appendChild(li);
      });
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }

    function currentItems() {
      return [].slice.call(list.querySelectorAll("button"));
    }

    levelsEl.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-svp-level]");
      if (!btn || btn.disabled) return;
      var level = LEVELS.filter(function (one) { return one.id === btn.getAttribute("data-svp-level"); })[0];
      var mine = options.filter(function (item) { return inLevel(level, item); });
      var turnOn = btn.getAttribute("aria-pressed") !== "true";
      mine.forEach(function (item) {
        setChip(item.chip, turnOn);
        if (!turnOn) exact = exact.filter(function (one) { return one !== item; });
      });
      renderTags();
      syncLevels();
    });

    input.addEventListener("input", function () {
      window.clearTimeout(timer);
      active = -1;
      var parsed = parseQuery(input.value);
      var items = options.filter(function (item) { return matches(item, parsed); });
      paintList(items);
      timer = window.setTimeout(function () {
        var hit = exactItem(parseQuery(input.value));
        if (hit) choose(hit);
      }, 450);
    });

    input.addEventListener("keydown", function (event) {
      var buttonsNow = currentItems();
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (!buttonsNow.length) return;
        event.preventDefault();
        active += event.key === "ArrowDown" ? 1 : -1;
        if (active < 0) active = buttonsNow.length - 1;
        if (active >= buttonsNow.length) active = 0;
        buttonsNow.forEach(function (btn, index) { btn.classList.toggle("is-on", index === active); });
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        window.clearTimeout(timer);
        if (active >= 0 && buttonsNow[active]) {
          buttonsNow[active].click();
          return;
        }
        var hit = exactItem(parseQuery(input.value));
        if (hit) choose(hit);
        return;
      }
      if (event.key === "Escape") closeList();
    });

    input.addEventListener("blur", function () {
      window.setTimeout(closeList, 120);
    });

    syncLevels();
  });
})();
