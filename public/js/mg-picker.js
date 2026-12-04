(function () {
  function activeStrengths() {
    return Array.from(document.querySelectorAll("#sidebarFilters .sp-item.active"))
      .map((el) => el.dataset.str)
      .filter(Boolean);
  }

  function choose(variants, card) {
    const wanted = activeStrengths();
    const pool = wanted.length ? variants.filter((variant) => wanted.includes(variant.strengthKey)) : variants;
    return pool.find((variant) => Number(variant.stock) > 0) || pool[0] || variants.find((variant) => Number(variant.stock) > 0) || variants[0];
  }

  function apply(card, variant) {
    if (!variant) return;
    card.dataset.str = variant.strengthKey || "";
    card.dataset.id = variant.id;
    card.querySelectorAll(".pc-link").forEach((link) => {
      link.href = "/products/" + (variant.slug || variant.id);
    });
    const name = card.querySelector(".pc-name a");
    if (name) name.textContent = variant.name || name.textContent;
    const wrap = card.querySelector(".pc-img-wrap");
    const link = card.querySelector(".pc-img-wrap .pc-link");
    let img = wrap && wrap.querySelector("img");
    if (variant.image) {
      if (!img && link) {
        img = document.createElement("img");
        img.alt = variant.name || "";
        link.insertBefore(img, link.firstChild);
      }
      if (img) {
        img.hidden = false;
        img.style.display = "";
        img.src = variant.image;
        img.alt = variant.name || img.alt;
        img.classList.toggle("is-loose", /blackberry|nic-?nac|lozenge/i.test(String(variant.image || "") + " " + String(variant.name || "") + " " + String(variant.slug || "")));
      }
      if (wrap) {
        const art = wrap.querySelector(".sv-art__txt");
        if (art) art.remove();
        wrap.style.background = "";
      }
    } else if (wrap && link) {
      if (img) img.remove();
      let art = wrap.querySelector(".sv-art__txt");
      if (!art) {
        art = document.createElement("span");
        art.className = "sv-art__txt";
        art.innerHTML = '<span class="sv-art__fl"></span> <span class="sv-art__mg"></span>';
        link.insertBefore(art, link.firstChild);
      }
      const flavour = String(variant.name || "Snus").split(" - ").pop();
      const fl = art.querySelector(".sv-art__fl");
      const mg = art.querySelector(".sv-art__mg");
      if (fl) fl.textContent = flavour;
      if (mg) mg.textContent = variant.mg + " mg";
      wrap.style.background = "#31435c";
    }
    ["pc-str-fill", "pc-str-strip"].forEach((cls) => {
      const el = card.querySelector("." + cls);
      if (el) el.style.background = variant.color;
    });
    const fill = card.querySelector(".pc-str-fill");
    if (fill && variant.pct) fill.style.width = variant.pct + "%";
    const label = card.querySelector(".pc-str-label");
    if (label) {
      label.textContent = variant.label || String(variant.strength || "").replace(/-/g, " ");
      label.style.color = variant.color;
    }
    const meta = card.querySelector(".pc-meta strong");
    if (meta) meta.textContent = variant.mg + "mg";
    const price = card.querySelector(".pc-price");
    if (price && variant.price != null) {
      const shown = Number(variant.price);
      const list = Number(variant.listPrice || 0);
      price.innerHTML = (list > shown ? "<small>£" + list.toFixed(2) + "</small>" : "") + "£" + shown.toFixed(2);
    }
    const add = card.querySelector("[data-sv-add]");
    if (add) {
      add.setAttribute("data-sv-add", variant.id);
      add.setAttribute("data-sv-name", variant.name || "");
      add.disabled = !(Number(variant.stock) > 0);
      add.textContent = Number(variant.stock) > 0 ? "Add" : "Sold out";
    }
    card.querySelectorAll(".mg-pill").forEach((pill) => {
      pill.classList.toggle("is-on", String(pill.dataset.mg) === String(variant.mg));
    });
  }

  function boot(card) {
    if (card.dataset.mgReady) return;
    const node = card.querySelector(".mg-data");
    if (!node) return;
    let variants = [];
    try {
      variants = JSON.parse(node.textContent);
    } catch (err) {
      return;
    }
    if (!variants.length) return;
    card.dataset.mgReady = "1";
    card.addEventListener("click", (event) => {
      const pill = event.target.closest(".mg-pill");
      if (!pill || pill.disabled) return;
      event.preventDefault();
      event.stopPropagation();
      const variant = variants.find((item) => String(item.mg) === String(pill.dataset.mg));
      if (variant && Number(variant.stock) > 0) apply(card, variant);
    });
    card.addEventListener("sv-mg-sync", () => apply(card, choose(variants, card)));
    if (activeStrengths().length) apply(card, choose(variants, card));
  }

  function scan() {
    document.querySelectorAll("[data-mg-card]").forEach(boot);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan);
  else scan();
})();
