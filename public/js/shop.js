document.addEventListener("DOMContentLoaded", () => {
  const brandSections = document.querySelectorAll(".shop-brand-section");

  brandSections.forEach((section) => {
    const carousel = section.querySelector("[data-brand-carousel]");
    const prev = section.querySelector(".shop-brand-arrow--prev");
    const next = section.querySelector(".shop-brand-arrow--next");

    if (!carousel) return;

    function updateArrowVisibility() {
      const canScroll = carousel.scrollWidth > carousel.clientWidth + 8;
      section.dataset.noScroll = canScroll ? "false" : "true";
    }

    function scrollCarousel(direction) {
      const firstCard = carousel.querySelector(".shop-product-card");
      const cardWidth = firstCard ? firstCard.getBoundingClientRect().width : 230;
      const gap = 18;
      const amount = (cardWidth + gap) * 2;

      carousel.scrollBy({
        left: direction === "next" ? amount : -amount,
        behavior: "smooth",
      });
    }

    prev?.addEventListener("click", () => scrollCarousel("prev"));
    next?.addEventListener("click", () => scrollCarousel("next"));

    updateArrowVisibility();
    window.addEventListener("resize", updateArrowVisibility);
  });
});

// ===== SHOP PAGE V2 (sidebar filters + grid) =====
// Only runs on pages that render the new #prodGrid markup (the redesigned
// /shop page and the wishlist page); a no-op everywhere else, including the
// old brand-carousel /collections/vapes page handled above.
(function () {
  const grid = document.getElementById("prodGrid");
  if (!grid) return;

  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || "";
  const prodCountEl = document.getElementById("prodCount");
  const emptyState = document.getElementById("emptyState");
  const activeFiltersEl = document.getElementById("activeFilters");
  const clearAllBtn = document.getElementById("clearAll");
  const priceSlider = document.getElementById("priceSlider");
  const priceVal = document.getElementById("priceVal");
  const loadMoreWrap = document.getElementById("loadMoreWrap");
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  const loadMoreInfo = document.getElementById("loadMoreInfo");
  const sortSelect = document.getElementById("sortSelect");

  const PAGE_SIZE = 12;
  let visibleCount = PAGE_SIZE;

  // ---- Toast ----
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("shopToast");
    if (!toast) return;
    document.getElementById("shopToastMsg").textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
  }

  // ---- Filtering ----
  function activeValues(selector, attr) {
    return Array.from(document.querySelectorAll(selector))
      .map((el) => el.dataset[attr])
      .filter(Boolean);
  }

  function currentFilterState() {
    return {
      strengths: activeValues(".sp-item.active", "str"),
      brands: activeValues(".cb-item.checked[data-brand]", "brand"),
      flavours: activeValues(".fp.active", "flavour"),
      formats: activeValues(".cb-item.checked[data-format]", "format"),
      maxPrice: priceSlider ? Number(priceSlider.value) : null,
    };
  }

  function applyFilters() {
    const state = currentFilterState();
    const cards = Array.from(grid.querySelectorAll(".pc"));
    let visible = 0;

    cards.forEach((card) => {
      const strOk = state.strengths.length === 0 || state.strengths.includes(card.dataset.str);
      const brandOk = state.brands.length === 0 || state.brands.includes(card.dataset.brand);
      const flavourTags = (card.dataset.flavour || "").split(" ").filter(Boolean);
      const flavourOk = state.flavours.length === 0 || state.flavours.some((f) => flavourTags.includes(f));
      const formatOk = state.formats.length === 0 || state.formats.includes(card.dataset.format);
      const priceOk = state.maxPrice == null || Number(card.dataset.price) <= state.maxPrice;
      const show = strOk && brandOk && flavourOk && formatOk && priceOk;

      card.dataset.matches = show ? "1" : "0";
      if (show) visible++;
    });

    revealVisible();

    if (prodCountEl) prodCountEl.textContent = String(visible);
    if (emptyState) emptyState.classList.toggle("visible", visible === 0);

    updateChips();
  }

  const BRAND_RANK = [
    "WHITE FOX", "NORDIC SPIRIT", "UBBS", "VELO", "77", "KILLA", "RUSH", "HIT", "NIC NAC",
    "SIBERIA", "PABLO", "CUBA", "ICEBERG", "GARANT",
  ];

  function brandRank(name) {
    const key = String(name || "").toUpperCase().replace(/Ü/g, "U").replace(/\s+/g, " ").trim();
    const index = BRAND_RANK.indexOf(key);
    return index === -1 ? BRAND_RANK.length : index;
  }

  function shouldUseColumns() {
    const sort = sortSelect ? sortSelect.value : "featured";
    const brands = document.querySelectorAll("#sidebarFilters .cb-item.checked[data-brand]");
    return sort === "featured" && brands.length === 0;
  }

  function flattenColumns() {
    grid.querySelectorAll(".sv-col .pc").forEach((card) => grid.appendChild(card));
    grid.querySelectorAll(".sv-col").forEach((col) => col.remove());
    grid.classList.remove("sv-cols");
    grid.parentElement?.classList.remove("is-cols");
  }

  function ensureColumnChrome() {
    if (grid.parentElement?.classList.contains("sv-cols-wrap")) return;
    const wrap = document.createElement("div");
    wrap.className = "sv-cols-wrap";
    grid.parentNode.insertBefore(wrap, grid);
    wrap.appendChild(grid);
    ["prev", "next"].forEach((dir) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `sv-cols-arrow sv-cols-arrow--${dir}`;
      btn.setAttribute("aria-label", dir === "prev" ? "Previous brands" : "Next brands");
      btn.innerHTML = `<i class="fa-solid fa-chevron-${dir === "prev" ? "left" : "right"}"></i>`;
      btn.addEventListener("click", () => {
        const col = grid.querySelector(".sv-col");
        const amount = col ? col.getBoundingClientRect().width + 14 : 260;
        grid.scrollBy({ left: dir === "prev" ? -amount : amount, behavior: "smooth" });
      });
      wrap.appendChild(btn);
    });
    const sync = () => {
      const max = grid.scrollWidth - grid.clientWidth - 4;
      const prev = wrap.querySelector(".sv-cols-arrow--prev");
      const next = wrap.querySelector(".sv-cols-arrow--next");
      if (prev) prev.disabled = grid.scrollLeft <= 4;
      if (next) next.disabled = grid.scrollLeft >= max;
    };
    grid.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    wrap._syncCols = sync;
  }

  function paintColumns(matching) {
    flattenColumns();
    ensureColumnChrome();
    const groups = new Map();
    matching.forEach((card) => {
      const key = String(card.dataset.brand || "").toUpperCase().replace(/Ü/g, "U").replace(/\s+/g, " ").trim();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(card);
    });
    const keys = Array.from(groups.keys()).sort((a, b) => {
      const rank = brandRank(a) - brandRank(b);
      return rank !== 0 ? rank : a.localeCompare(b);
    });
    grid.querySelectorAll('.pc[data-matches="0"]').forEach((card) => {
      card.style.display = "none";
    });
    keys.forEach((key) => {
      const cards = groups.get(key).sort((a, b) => Number(a.dataset.seq || 0) - Number(b.dataset.seq || 0));
      const section = document.createElement("section");
      section.className = "sv-col";
      const head = document.createElement("header");
      head.className = "sv-col__head";
      const title = document.createElement("strong");
      title.textContent = cards[0].querySelector(".pc-brand")?.textContent.trim() || key;
      const count = document.createElement("span");
      count.textContent = String(cards.length);
      head.append(title, count);
      const list = document.createElement("div");
      list.className = "sv-col__list";
      cards.forEach((card) => {
        card.style.display = "";
        list.appendChild(card);
      });
      section.append(head, list);
      grid.appendChild(section);
    });
    grid.classList.add("sv-cols");
    grid.parentElement?.classList.add("is-cols");
    grid.scrollLeft = 0;
    if (grid.parentElement?._syncCols) grid.parentElement._syncCols();
  }

  function revealVisible() {
    const matching = Array.from(grid.querySelectorAll('.pc[data-matches="1"]'));
    if (shouldUseColumns()) {
      paintColumns(matching);
      if (loadMoreWrap) loadMoreWrap.style.display = "none";
      return;
    }

    flattenColumns();
    matching.forEach((card, i) => {
      card.style.display = i < visibleCount ? "" : "none";
    });
    grid.querySelectorAll('.pc[data-matches="0"]').forEach((card) => {
      card.style.display = "none";
    });

    if (loadMoreWrap) {
      const hasMore = matching.length > visibleCount;
      loadMoreWrap.style.display = matching.length === 0 ? "none" : "block";
      if (loadMoreBtn) loadMoreBtn.style.display = hasMore ? "" : "none";
      if (loadMoreInfo) {
        loadMoreInfo.textContent = hasMore
          ? `Showing ${Math.min(visibleCount, matching.length)} of ${matching.length} products`
          : `Showing all ${matching.length} product${matching.length === 1 ? "" : "s"}`;
      }
    }
  }

  function labelFor(el) {
    if (el.dataset.str) return el.querySelector(".sp-name")?.textContent.trim() || el.dataset.str;
    if (el.dataset.brand) return el.childNodes[1]?.textContent.trim() || el.dataset.brand;
    if (el.dataset.flavour) return el.textContent.trim();
    if (el.dataset.format) return el.childNodes[1]?.textContent.trim() || el.dataset.format;
    return "";
  }

  function updateChips() {
    if (!activeFiltersEl) return;

    const activeEls = [
      ...document.querySelectorAll("#sidebarFilters .sp-item.active, #sidebarFilters .cb-item.checked, #sidebarFilters .fp.active"),
    ];

    activeFiltersEl.innerHTML = "";

    activeEls.forEach((el) => {
      const chip = document.createElement("div");
      chip.className = "af-chip";
      chip.innerHTML = `<i class="fa-solid fa-xmark"></i> ${labelFor(el)}`;
      chip.addEventListener("click", () => {
        deactivate(el);
        applyFilters();
      });
      activeFiltersEl.appendChild(chip);
    });

    if (activeEls.length > 0) {
      const clear = document.createElement("div");
      clear.className = "af-chip af-chip-clear";
      clear.innerHTML = `<i class="fa-solid fa-xmark"></i> Clear all`;
      clear.addEventListener("click", clearFilters);
      activeFiltersEl.appendChild(clear);
    }

    clearAllBtn?.classList.toggle("visible", activeEls.length > 0);
  }

  function deactivate(el) {
    const attr = el.dataset.str ? "str" : el.dataset.brand ? "brand" : el.dataset.flavour ? "flavour" : "format";
    const key = el.dataset[attr];
    document.querySelectorAll(`[data-${attr}="${CSS.escape(key)}"]`).forEach((twin) => twin.classList.remove("active", "checked"));
  }

  function clearFilters() {
    document.querySelectorAll(".sp-item.active, .cb-item.checked, .fp.active").forEach((el) => {
      el.classList.remove("active", "checked");
    });
    if (priceSlider) syncPrice(priceSlider.max);
    visibleCount = PAGE_SIZE;
    applyFilters();
  }

  clearAllBtn?.addEventListener("click", clearFilters);

  // Toggle handlers (delegated so mobile-panel clones work identically)
  document.addEventListener("click", (event) => {
    const spItem = event.target.closest(".sp-item");
    if (spItem) {
      const key = spItem.dataset.str;
      const nowActive = !spItem.classList.contains("active");
      document.querySelectorAll(`.sp-item[data-str="${CSS.escape(key)}"]`).forEach((el) => el.classList.toggle("active", nowActive));
      visibleCount = PAGE_SIZE;
      applyFilters();
      return;
    }

    const cbItem = event.target.closest(".cb-item");
    if (cbItem) {
      const key = cbItem.dataset.brand || cbItem.dataset.format;
      const attr = cbItem.dataset.brand ? "brand" : "format";
      const nowChecked = !cbItem.classList.contains("checked");
      document.querySelectorAll(`.cb-item[data-${attr}="${CSS.escape(key)}"]`).forEach((el) => el.classList.toggle("checked", nowChecked));
      visibleCount = PAGE_SIZE;
      applyFilters();
      return;
    }

    const fpItem = event.target.closest(".fp");
    if (fpItem) {
      const key = fpItem.dataset.flavour;
      const nowActive = !fpItem.classList.contains("active");
      document.querySelectorAll(`.fp[data-flavour="${CSS.escape(key)}"]`).forEach((el) => el.classList.toggle("active", nowActive));
      visibleCount = PAGE_SIZE;
      applyFilters();
      return;
    }
  });

  function syncPrice(value) {
    document.querySelectorAll(".shop-v2 input[type='range']").forEach((el) => {
      el.value = value;
    });
    document.querySelectorAll(".price-val").forEach((el) => {
      el.textContent = "£" + value;
    });
  }

  document.addEventListener("input", (event) => {
    const slider = event.target;
    if (!(slider instanceof HTMLInputElement) || slider.type !== "range" || !slider.closest(".filters, #priceSlider")) return;
    syncPrice(slider.value);
    visibleCount = PAGE_SIZE;
    applyFilters();
  });

  // ---- Sort ----
  sortSelect?.addEventListener("change", () => {
    flattenColumns();
    const cards = Array.from(grid.querySelectorAll(".pc"));
    const v = sortSelect.value;

    cards.sort((a, b) => {
      if (v === "price-asc") return Number(a.dataset.price) - Number(b.dataset.price);
      if (v === "price-desc") return Number(b.dataset.price) - Number(a.dataset.price);
      if (v === "name") return a.dataset.name.localeCompare(b.dataset.name);
      if (v === "newest") return Number(b.dataset.created || 0) - Number(a.dataset.created || 0);
      return Number(a.dataset.seq || 0) - Number(b.dataset.seq || 0);
    });

    cards.forEach((c) => grid.appendChild(c));
    revealVisible();
  });

  // ---- View toggle ----
  const vbGrid = document.getElementById("vbGrid");
  const vbList = document.getElementById("vbList");
  vbGrid?.addEventListener("click", () => {
    grid.classList.remove("list-view");
    vbGrid.classList.add("active");
    vbList?.classList.remove("active");
  });
  vbList?.addEventListener("click", () => {
    grid.classList.add("list-view");
    vbList.classList.add("active");
    vbGrid?.classList.remove("active");
  });

  // ---- Load more ----
  loadMoreBtn?.addEventListener("click", () => {
    visibleCount += PAGE_SIZE;
    revealVisible();
  });

  // ---- Mobile filter panel (clones the real sidebar so both stay in sync) ----
  const openBtn = document.getElementById("openFiltersBtn");
  const closeBtn = document.getElementById("closeFiltersBtn");
  const applyBtn = document.getElementById("applyFiltersBtn");
  const overlay = document.getElementById("filterOverlay");
  const panel = document.getElementById("filterPanel");
  const panelBody = document.getElementById("filterPanelBody");
  const sidebar = document.getElementById("sidebarFilters");

  function openFilters() {
    if (panelBody && sidebar && !panelBody.dataset.cloned) {
      const clone = sidebar.cloneNode(true);
      clone.removeAttribute("id");
      clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      panelBody.appendChild(clone);
      panelBody.dataset.cloned = "1";
    }
    overlay?.classList.add("open");
    panel?.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeFilters() {
    overlay?.classList.remove("open");
    panel?.classList.remove("open");
    document.body.style.overflow = "";
  }

  openBtn?.addEventListener("click", openFilters);
  closeBtn?.addEventListener("click", closeFilters);
  overlay?.addEventListener("click", closeFilters);
  applyBtn?.addEventListener("click", closeFilters);

  // ---- Quick add to cart ----
  document.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-quick-add]");
    if (!btn || btn.disabled) return;

    btn.disabled = true;
    const originalHtml = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Adding…';

    try {
      const res = await fetch(`/cart/add/${btn.dataset.productId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "x-csrf-token": csrfToken },
        body: JSON.stringify({ quantity: 1 }),
      });
      const data = await res.json().catch(() => ({}));

      if (data.ok) {
        showToast(`Added ${btn.dataset.productName}!`);
        if (typeof window.loadCart === "function") window.loadCart();
      } else {
        showToast(data.message || "Could not add to cart");
      }
    } catch (err) {
      showToast("Could not add to cart");
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  });

  // ---- Wishlist toggle ----
  document.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-wish-toggle]");
    if (!btn) return;

    try {
      const res = await fetch(`/wishlist/toggle/${btn.dataset.productId}`, {
        method: "POST",
        headers: { Accept: "application/json", "x-csrf-token": csrfToken },
      });

      if (res.status === 401) {
        window.location.href = "/auth/login";
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!data.ok) return;

      document.querySelectorAll(`[data-wish-toggle][data-product-id="${CSS.escape(btn.dataset.productId)}"]`).forEach((el) => {
        el.classList.toggle("on", data.wishlisted);
        const icon = el.querySelector("i");
        if (icon) icon.className = data.wishlisted ? "fa-solid fa-heart" : "fa-regular fa-heart";
      });

      showToast(data.wishlisted ? "Added to wishlist" : "Removed from wishlist");
    } catch (err) {
      showToast("Something went wrong");
    }
  });

  // ---- Header Brands menu: filter in place on /shop ----
  // Other pages leave the links as normal navigation. Ctrl/cmd/shift/alt
  // clicks are left alone so they still open a new tab.
  function onShopPage() {
    return location.pathname === "/shop" || location.pathname === "/shop/";
  }

  function normBrand(name) {
    return String(name || "")
      .toUpperCase()
      .replace(/Ü/g, "U")
      .replace(/\s+/g, " ")
      .trim();
  }

  function distinctBrands() {
    const found = new Set();
    grid.querySelectorAll(".pc").forEach((card) => found.add(normBrand(card.dataset.brand)));
    return found;
  }

  function brandListOf(root) {
    const item = root.querySelector(".cb-item[data-brand]");
    return item ? item.parentElement : null;
  }

  const headingEl = document.querySelector(".shop-v2 .ch-title");
  let hydrated = false;
  let hydratePromise = null;

  function cueEl() {
    let el = document.querySelector(".sv-brand-cue");
    if (el) return el;
    const brandsGrid = document.querySelector(".nav-mega__grid--brands");
    if (!brandsGrid || !brandsGrid.parentElement) return null;
    el = document.createElement("p");
    el.className = "sv-brand-cue";
    el.hidden = true;
    el.setAttribute("aria-live", "polite");
    brandsGrid.parentElement.insertBefore(el, brandsGrid);
    return el;
  }

  function prettyBrand(raw) {
    const key = normBrand(raw);
    const link = Array.from(document.querySelectorAll(".nav-mega__grid--brands a")).find((anchor) => {
      try {
        return normBrand(new URL(anchor.href, location.origin).searchParams.get("brand")) === key;
      } catch (err) {
        return false;
      }
    });
    if (link) {
      const copy = link.cloneNode(true);
      copy.querySelectorAll("small").forEach((node) => node.remove());
      const text = copy.textContent.replace(/\s+/g, " ").trim();
      if (text) return text;
    }
    return String(raw || "")
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  function markMenu(key) {
    document.querySelectorAll(".nav-mega__grid--brands a").forEach((anchor) => {
      let match = false;
      try {
        match = !!key && normBrand(new URL(anchor.href, location.origin).searchParams.get("brand")) === key;
      } catch (err) {
        match = false;
      }
      anchor.classList.toggle("is-active", match);
      if (match) anchor.setAttribute("aria-current", "true");
      else anchor.removeAttribute("aria-current");
    });
  }

  function setCue(label, count) {
    const el = cueEl();
    if (!el) return;
    if (!label) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = `Showing ${label} (${count})`;
  }

  function setHeading(label) {
    if (!headingEl) return;
    const params = new URL(location.href).searchParams;
    if (params.get("mix") || params.get("category")) return;
    if (!headingEl.dataset.svBase) {
      headingEl.dataset.svBase = params.get("brand") ? "All Nicotine Pouches" : headingEl.textContent.trim();
    }
    headingEl.textContent = label || headingEl.dataset.svBase;
  }

  function writeBrandUrl(brandValue) {
    const url = new URL(location.href);
    if (brandValue) url.searchParams.set("brand", brandValue);
    else url.searchParams.delete("brand");
    const next = url.pathname + url.search;
    if (next === location.pathname + location.search) return;
    history.pushState({ svShopBrand: brandValue || "" }, "", next);
  }

  function sortFeatured() {
    if (sortSelect) sortSelect.value = "featured";
    const cards = Array.from(grid.querySelectorAll(".pc"));
    cards.sort((a, b) => Number(a.dataset.seq || 0) - Number(b.dataset.seq || 0));
    cards.forEach((card) => grid.appendChild(card));
  }

  function nudgeGrid() {
    if (window.innerWidth <= 900) return;
    const menu = document.querySelector(".nav-mega__grid--brands")?.closest(".nav-mega");
    const menuBottom = menu ? Math.min(menu.getBoundingClientRect().bottom, window.innerHeight * 0.58) : 160;
    const top = grid.getBoundingClientRect().top;
    const target = Math.max(menuBottom + 16, 96);
    if (top >= target && top < window.innerHeight - 160) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + top - target), behavior: "auto" });
  }

  function refreshDrawerClone() {
    if (!panelBody || !panelBody.dataset.cloned) return;
    panelBody.innerHTML = "";
    delete panelBody.dataset.cloned;
    if (panel?.classList.contains("open") && sidebar) {
      const clone = sidebar.cloneNode(true);
      clone.removeAttribute("id");
      clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      panelBody.appendChild(clone);
      panelBody.dataset.cloned = "1";
    }
  }

  function ensureCatalogue(targetKey) {
    if (hydrated) return Promise.resolve();
    const present = distinctBrands();
    const narrowed = present.size <= 1 && new URL(location.href).searchParams.get("brand");
    if (!narrowed || present.has(targetKey)) {
      if (!narrowed) hydrated = true;
      return Promise.resolve();
    }
    if (!hydratePromise) {
      const url = new URL(location.href);
      url.searchParams.delete("brand");
      hydratePromise = fetch(url.pathname + url.search, { headers: { Accept: "text/html" } })
        .then((res) => {
          if (!res.ok) throw new Error("shop");
          return res.text();
        })
        .then((html) => {
          const doc = new DOMParser().parseFromString(html, "text/html");
          const nextGrid = doc.getElementById("prodGrid");
          if (!nextGrid) throw new Error("grid");
          grid.innerHTML = nextGrid.innerHTML;
          const nextList = brandListOf(doc);
          const currentList = brandListOf(document);
          if (nextList && currentList) currentList.innerHTML = nextList.innerHTML;
          refreshDrawerClone();
          hydrated = true;
        })
        .catch((err) => {
          hydratePromise = null;
          throw err;
        });
    }
    return hydratePromise;
  }

  function applyBrandSelection(brandValue) {
    const key = brandValue ? normBrand(brandValue) : "";
    document.querySelectorAll(".cb-item[data-brand]").forEach((el) => {
      el.classList.toggle("checked", key !== "" && normBrand(el.dataset.brand) === key);
    });
    sortFeatured();
    visibleCount = PAGE_SIZE;
    applyFilters();
    const count = grid.querySelectorAll('.pc[data-matches="1"]').length;
    markMenu(key);
    setCue(key ? prettyBrand(brandValue) : "", count);
    setHeading(key ? prettyBrand(brandValue) : "");
    return count;
  }

  function selectBrand(brandValue, opts) {
    const key = brandValue ? normBrand(brandValue) : "";
    grid.classList.add("is-filtering");
    grid.setAttribute("aria-busy", "true");
    const finish = () => {
      window.setTimeout(() => {
        grid.classList.remove("is-filtering");
        grid.removeAttribute("aria-busy");
      }, 180);
    };
    const run = () => {
      applyBrandSelection(brandValue);
      if (!opts || opts.push !== false) writeBrandUrl(brandValue || "");
      if (!opts || opts.nudge !== false) nudgeGrid();
      finish();
    };
    if (!key) {
      run();
      return;
    }
    ensureCatalogue(key)
      .then(run)
      .catch(() => {
        finish();
        if (opts && opts.href) window.location.href = opts.href;
      });
  }

  if (onShopPage()) {
    document.addEventListener(
      "click",
      (event) => {
        const link = event.target.closest(".nav-mega__grid--brands a");
        if (!link) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        let brandValue = "";
        try {
          brandValue = new URL(link.href, location.origin).searchParams.get("brand") || "";
        } catch (err) {
          return;
        }
        if (!brandValue) return;
        event.preventDefault();
        event.stopPropagation();
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        selectBrand(brandValue, { push: true, href: link.href });
      },
      true
    );

    window.addEventListener("popstate", () => {
      if (!onShopPage()) return;
      selectBrand(new URL(location.href).searchParams.get("brand") || "", { push: false, nudge: false });
    });
  }

  // Initial paint
  applyFilters();
  if (onShopPage()) {
    const initialBrand = new URL(location.href).searchParams.get("brand");
    if (initialBrand) {
      const key = normBrand(initialBrand);
      markMenu(key);
      setCue(prettyBrand(initialBrand), grid.querySelectorAll('.pc[data-matches="1"]').length);
    }
  }
})();
