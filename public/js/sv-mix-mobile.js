/* Mobile-only Mix & Match strength filter. Desktop pills and rows are untouched. */
(function () {
  var root = document.querySelector("[data-svmg-root]");
  var box = document.querySelector("[data-sv33m]");
  if (!root || !box) return;

  var mq = window.matchMedia("(max-width: 768px)");
  var CAP = 8;
  var bands = [
    { label: "Low", test: function (n) { return n < 10; } },
    { label: "Medium", test: function (n) { return n >= 10 && n < 20; } },
    { label: "Strong", test: function (n) { return n >= 20 && n < 35; } },
    { label: "Extra strong", test: function (n) { return n >= 35; } },
  ];

  var groups = [];
  root.querySelectorAll(".sv33-row").forEach(function (row) {
    var mg = Number(row.getAttribute("data-mg"));
    if (!mg) return;
    groups.push({
      mg: mg,
      cards: [].slice.call(row.querySelectorAll(":scope > .sv36-grid > .v4-card-wrap")),
    });
  });
  groups.sort(function (a, b) { return a.mg - b.mg; });
  if (!groups.length) return;

  var openBtn = box.querySelector("[data-sv33m-open]");
  var badge = box.querySelector("[data-sv33m-badge]");
  var chips = box.querySelector("[data-sv33m-chips]");
  var grid = box.querySelector("[data-sv33m-grid]");
  var overlay = box.querySelector("[data-sv33m-overlay]");
  var panel = box.querySelector("[data-sv33m-panel]");
  var body = box.querySelector("[data-sv33m-body]");
  var applied = [groups[0].mg];
  var pending = applied.slice();

  bands.forEach(function (band) {
    var items = groups.filter(function (g) { return band.test(g.mg); });
    if (!items.length) return;
    var block = document.createElement("div");
    var title = document.createElement("p");
    title.className = "sv33-m__label";
    title.textContent = band.label;
    block.appendChild(title);
    items.forEach(function (g) {
      var label = document.createElement("label");
      label.className = "sv33-m__tick";
      var input = document.createElement("input");
      input.type = "checkbox";
      input.value = String(g.mg);
      var text = document.createElement("span");
      text.textContent = g.mg + " mg";
      label.appendChild(input);
      label.appendChild(text);
      block.appendChild(label);
    });
    body.appendChild(block);
  });

  function selectedSet() {
    var set = {};
    applied.forEach(function (mg) { set[mg] = 1; });
    return set;
  }

  function paint() {
    if (!mq.matches) return;
    var on = selectedSet();
    badge.hidden = applied.length === 0;
    badge.textContent = String(applied.length);
    chips.innerHTML = "";
    applied.forEach(function (mg) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "sv33-m__chip";
      chip.textContent = mg + " mg \u00d7";
      chip.addEventListener("click", function () {
        applied = applied.filter(function (n) { return n !== mg; });
        if (!applied.length) applied = [groups[0].mg];
        paint();
      });
      chips.appendChild(chip);
    });
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    var lists = groups.filter(function (g) { return on[g.mg]; });
    var picked = [];
    var i = 0;
    while (picked.length < CAP) {
      var added = false;
      for (var li = 0; li < lists.length && picked.length < CAP; li++) {
        if (lists[li].cards[i]) {
          picked.push(lists[li].cards[i]);
          added = true;
        }
      }
      if (!added) break;
      i++;
    }
    if (!picked.length) {
      var empty = document.createElement("p");
      empty.className = "sv33-m__empty";
      empty.textContent = "No cans at this strength.";
      grid.appendChild(empty);
      return;
    }
    picked.forEach(function (card) {
      var copy = card.cloneNode(true);
      copy.querySelectorAll("img").forEach(function (img) { img.loading = "lazy"; img.decoding = "async"; });
      grid.appendChild(copy);
    });
  }

  function syncTicks() {
    pending = applied.slice();
    box.querySelectorAll(".sv33-m__tick input").forEach(function (input) {
      input.checked = pending.indexOf(Number(input.value)) !== -1;
    });
  }

  function setOpen(on) {
    panel.classList.toggle("is-on", on);
    overlay.classList.toggle("is-on", on);
    openBtn.setAttribute("aria-expanded", on ? "true" : "false");
    document.body.style.overflow = on ? "hidden" : "";
  }

  openBtn.addEventListener("click", function () {
    syncTicks();
    setOpen(true);
  });
  function close() { setOpen(false); }
  overlay.addEventListener("click", close);
  box.querySelector("[data-sv33m-close]").addEventListener("click", close);
  box.querySelector("[data-sv33m-clear]").addEventListener("click", function () {
    pending = [];
    box.querySelectorAll(".sv33-m__tick input").forEach(function (input) { input.checked = false; });
  });
  body.addEventListener("change", function (event) {
    var input = event.target;
    if (!input || input.type !== "checkbox") return;
    var mg = Number(input.value);
    pending = pending.filter(function (n) { return n !== mg; });
    if (input.checked) pending.push(mg);
    pending.sort(function (a, b) { return a - b; });
  });
  box.querySelector("[data-sv33m-apply]").addEventListener("click", function () {
    applied = pending.slice();
    if (!applied.length) applied = [groups[0].mg];
    setOpen(false);
    paint();
  });

  function onMode() {
    if (!mq.matches) {
      setOpen(false);
      return;
    }
    paint();
  }
  if (mq.addEventListener) mq.addEventListener("change", onMode);
  else if (mq.addListener) mq.addListener(onMode);
  onMode();
})();
