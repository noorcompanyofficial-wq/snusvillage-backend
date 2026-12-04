(function () {
  const INSTALL_KEY = "sv_a2hs_dismissed";
  const FAV_KEY = "sv_favourites";
  const installRoot = document.getElementById("svInstall");
  const installTitle = document.getElementById("svInstallTitle");
  const installText = document.getElementById("svInstallText");
  const installAccept = document.getElementById("svInstallAccept");
  let deferredPrompt = null;
  let syncing = false;

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function isAgeOpen() {
    const modal = document.getElementById("ageModal");
    return Boolean(modal && modal.classList.contains("is-visible"));
  }

  function isCookiePending() {
    const banner = document.getElementById("cookieBanner");
    if (!banner) return false;
    return !localStorage.getItem("cookiesChoice");
  }

  function promoNodes() {
    return Array.from(document.querySelectorAll("#promoPopup, [data-sv-promo], .promo-popup"));
  }

  function isPromoVisible() {
    return promoNodes().some((node) => {
      if (node.hidden) return false;
      const style = window.getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden") return false;
      return node.classList.contains("is-visible") || node.getAttribute("aria-hidden") === "false";
    });
  }

  function isIos() {
    const ua = window.navigator.userAgent || "";
    return (
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );
  }

  function hideInstall() {
    if (installRoot) installRoot.hidden = true;
  }

  function fillInstall(kind) {
    if (!installRoot || !installTitle || !installText || !installAccept) return;
    if (kind === "ios") {
      installTitle.textContent = "Add Snus Village";
      installText.textContent = "Tap Share, then Add to Home Screen.";
      installAccept.hidden = true;
    } else {
      installTitle.textContent = "Add Snus Village";
      installText.textContent =
        "Install the shop on your home screen for a faster app-style visit.";
      installAccept.hidden = false;
    }
  }

  function revealInstall() {
    if (!installRoot || isStandalone()) return;
    const preview = new URLSearchParams(window.location.search).get("a2hs") === "preview";
    if (!preview && localStorage.getItem(INSTALL_KEY)) return;
    if (preview) {
      fillInstall("native");
      installRoot.hidden = false;
      return;
    }
    if (deferredPrompt) {
      fillInstall("native");
      installRoot.hidden = false;
      return;
    }
    if (isIos()) {
      fillInstall("ios");
      installRoot.hidden = false;
    }
  }

  function syncShell() {
    if (syncing) return;
    syncing = true;
    const ageOpen = isAgeOpen();
    if (!ageOpen) document.documentElement.classList.remove("sv-age-pending");
    const cookiePending = !ageOpen && isCookiePending();
    document.body.classList.toggle("sv-cookie-pending", cookiePending);
    const promoOpen = !ageOpen && !cookiePending && isPromoVisible();
    document.body.classList.toggle("sv-promo-open", promoOpen);

    const onSensitivePage =
      location.pathname.startsWith("/checkout") || location.pathname.startsWith("/admin");
    if (onSensitivePage || ageOpen || cookiePending || promoOpen) hideInstall();
    else revealInstall();
    syncing = false;
  }

  function bindCookies() {
    const banner = document.getElementById("cookieBanner");
    if (!banner) return;
    if (localStorage.getItem("cookiesChoice")) banner.style.display = "none";

    const choose = (value) => {
      localStorage.setItem("cookiesChoice", value);
      banner.style.display = "none";
      syncShell();
    };
    document.getElementById("acceptCookies")?.addEventListener("click", () => choose("accepted"));
    document.getElementById("rejectCookies")?.addEventListener("click", () => choose("rejected"));
  }

  function readFavs() {
    try {
      const parsed = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeFavs(items) {
    localStorage.setItem(FAV_KEY, JSON.stringify(items));
    document.querySelectorAll(".sv-fav-btn").forEach(syncFavButton);
    const badge = document.getElementById("svTabFavCount");
    if (badge) {
      badge.textContent = String(items.length);
      badge.hidden = items.length < 1;
    }
    renderFavourites();
  }

  function syncFavButton(button) {
    const saved = readFavs().some((item) => item.id === button.dataset.favId);
    button.classList.toggle("is-saved", saved);
    button.setAttribute("aria-pressed", saved ? "true" : "false");
    const icon = button.querySelector("i");
    if (icon) icon.className = saved ? "fa-solid fa-heart" : "fa-regular fa-heart";
    const label = button.querySelector("span");
    if (label) label.textContent = saved ? "Saved" : "Save";
  }

  function toggleFav(button) {
    const id = button.dataset.favId;
    if (!id) return;
    const items = readFavs();
    const existing = items.findIndex((item) => item.id === id);
    if (existing >= 0) {
      items.splice(existing, 1);
    } else {
      items.unshift({
        id,
        slug: button.dataset.favSlug || id,
        name: button.dataset.favName || "Product",
        price: button.dataset.favPrice || "",
        image: button.dataset.favImage || "",
        brand: button.dataset.favBrand || "",
      });
    }
    writeFavs(items);
  }

  function renderFavourites() {
    const root = document.getElementById("svFavourites");
    if (!root) return;
    const items = readFavs();
    if (!items.length) {
      root.innerHTML =
        '<div class="sv-fav-empty"><h2>No saved products yet</h2><p>Tap the heart on a product to keep it here.</p><a href="/shop">Browse the shop</a></div>';
      return;
    }

    root.replaceChildren();
    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "sv-fav-card";

      const image = document.createElement("img");
      image.alt = "";
      image.src = item.image || "/images/logo/snus-village-logo.webp";
      card.appendChild(image);

      const copy = document.createElement("div");
      const title = document.createElement("h2");
      const link = document.createElement("a");
      link.href = "/products/" + encodeURIComponent(item.slug || item.id);
      link.textContent = item.name || "Product";
      title.appendChild(link);
      copy.appendChild(title);
      const meta = document.createElement("p");
      meta.textContent = item.brand || "Snus Village";
      copy.appendChild(meta);
      if (item.price) {
        const price = document.createElement("strong");
        price.textContent = "£" + item.price;
        copy.appendChild(price);
      }
      card.appendChild(copy);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "sv-fav-card__remove";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        writeFavs(readFavs().filter((saved) => saved.id !== item.id));
      });
      card.appendChild(remove);
      root.appendChild(card);
    });
  }

  function setCartBadge(count) {
    const badge = document.getElementById("svTabCartCount");
    if (!badge) return;
    const total = Number(count) || 0;
    badge.textContent = total > 99 ? "99+" : String(total);
    badge.hidden = total < 1;
  }

  async function refreshCartBadge() {
    if (location.pathname.startsWith("/checkout") || location.pathname.startsWith("/admin")) return;
    try {
      const response = await fetch("/cart/items", {
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      const type = response.headers.get("content-type") || "";
      if (!response.ok || !type.includes("json")) return;
      const data = await response.json();
      const count = (data.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      setCartBadge(count);
    } catch (error) {
      /* Basket badge stays quiet when the cart API is unavailable. */
    }
  }

  function lazyMaps() {
    const frames = document.querySelectorAll("iframe[data-map-src]");
    if (!frames.length) return;
    const load = (frame) => {
      if (!frame.getAttribute("src") && frame.dataset.mapSrc) frame.src = frame.dataset.mapSrc;
    };
    if (!("IntersectionObserver" in window)) {
      frames.forEach(load);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          load(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "240px" }
    );
    frames.forEach((frame) => observer.observe(frame));
  }

  function registerWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    });
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("a2hs") === "reset") localStorage.removeItem(INSTALL_KEY);
  if (isStandalone()) document.documentElement.classList.add("sv-standalone");

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    syncShell();
  });

  window.addEventListener("appinstalled", () => {
    localStorage.setItem(INSTALL_KEY, "installed");
    deferredPrompt = null;
    hideInstall();
  });

  installAccept?.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      localStorage.setItem(INSTALL_KEY, choice.outcome || "dismissed");
    } catch (error) {
      localStorage.setItem(INSTALL_KEY, "dismissed");
    }
    deferredPrompt = null;
    hideInstall();
  });

  document.getElementById("svInstallDismiss")?.addEventListener("click", () => {
    localStorage.setItem(INSTALL_KEY, "dismissed");
    hideInstall();
  });

  document.addEventListener("click", (event) => {
    const favButton = event.target.closest(".sv-fav-btn");
    if (favButton) {
      event.preventDefault();
      event.stopPropagation();
      toggleFav(favButton);
      return;
    }
    if (event.target.closest("#promoPopupClose, [data-sv-promo-close]")) {
      window.setTimeout(syncShell, 0);
    }
  });

  document.addEventListener("sv:cart-count", (event) => {
    setCartBadge(event.detail && event.detail.count);
  });

  const ageModal = document.getElementById("ageModal");
  if (ageModal) {
    new MutationObserver(syncShell).observe(ageModal, {
      attributes: true,
      attributeFilter: ["class"],
    });
  }
  promoNodes().forEach((node) => {
    new MutationObserver(syncShell).observe(node, {
      attributes: true,
      attributeFilter: ["class", "hidden", "aria-hidden"],
    });
  });

  bindCookies();
  document.querySelectorAll(".sv-fav-btn").forEach(syncFavButton);
  writeFavs(readFavs());
  renderFavourites();
  refreshCartBadge();
  lazyMaps();
  registerWorker();
  syncShell();
})();
