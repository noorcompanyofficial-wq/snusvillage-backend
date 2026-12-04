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
    const img = card.querySelector(".pc-img-wrap img");
    if (img && variant.image) {
      img.src = variant.image;
      img.alt = variant.name || img.alt;
    }
    ["pc-str-fill", "pc-str-strip"].forEach((cls) => {
      const el = card.querySelector("." + cls);
      if (el) el.style.background = variant.color;
    });
    const label = card.querySelector(".pc-str-label");
    if (label) {
      label.textContent = String(variant.strength || "").replace(/-/g, " ");
      label.style.color = variant.color;
    }
    const meta = card.querySelector(".pc-meta strong");
    if (meta) meta.textContent = variant.mg + "mg";
    const price = card.querySelector(".pc-price");
    if (price && variant.price != null) price.textContent = "£" + Number(variant.price).toFixed(2);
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
