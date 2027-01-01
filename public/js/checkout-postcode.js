(function () {
  const form = document.getElementById("checkoutForm");
  const postcodeInput = document.getElementById("checkoutPostcode");
  const wrap = document.getElementById("postcodeCheckWrap");
  const note = document.getElementById("postcodeCheckNote");
  const switchBtn = document.getElementById("switchToCollectBtn");
  const payBlockNote = document.getElementById("checkoutPayBlockNote");
  const savedAddressSelect = document.querySelector("[data-saved-address-select]");
  const collectRadio = document.querySelector(
    'input[name="fulfilmentMethod"][value="click_collect"]'
  );

  if (!form || !postcodeInput || !wrap || !note) return;

  const csrfToken =
    form.querySelector('[name="_csrf"]')?.value ||
    document.querySelector('meta[name="csrf-token"]')?.content ||
    "";

  let debounceTimer = 0;
  let requestId = 0;
  let latestReason = "";
  let latestMessage = "";

  function selectedFulfilment() {
    return document.querySelector('input[name="fulfilmentMethod"]:checked')?.value || "delivery";
  }

  function hideCheck() {
    wrap.hidden = true;
    note.textContent = "";
    note.className = "checkout-postcode-note";
    if (switchBtn) switchBtn.hidden = true;
  }

  function clearPayBlock() {
    if (!payBlockNote) return;
    payBlockNote.hidden = true;
    payBlockNote.textContent = "";
  }

  function showPayBlock(message) {
    if (!payBlockNote || !message) return;
    payBlockNote.textContent = message;
    payBlockNote.hidden = false;
  }

  function blockingReason() {
    return latestReason === "outside_radius" || latestReason === "invalid_postcode";
  }

  function renderResult(result) {
    latestReason = result?.reason || "";
    latestMessage = result?.message || "";

    if (selectedFulfilment() === "click_collect") {
      hideCheck();
      clearPayBlock();
      return;
    }

    if (
      !latestMessage ||
      latestReason === "lookup_unavailable" ||
      latestReason === "rate_limited"
    ) {
      hideCheck();
      if (!blockingReason()) clearPayBlock();
      return;
    }

    wrap.hidden = false;
    note.textContent = latestMessage;
    note.className =
      "checkout-postcode-note " +
      (result.ok && latestReason === "within_radius" ? "is-ok" : "is-error");

    if (switchBtn) {
      switchBtn.hidden = latestReason !== "outside_radius";
    }

    if (!blockingReason()) clearPayBlock();
  }

  async function checkPostcode() {
    if (selectedFulfilment() === "click_collect") {
      hideCheck();
      clearPayBlock();
      return;
    }

    const postcode = String(postcodeInput.value || "").trim();
    if (!postcode) {
      latestReason = "";
      latestMessage = "";
      hideCheck();
      clearPayBlock();
      return;
    }

    const currentRequest = ++requestId;

    try {
      const response = await fetch("/checkout/postcode-check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "x-csrf-token": csrfToken,
        },
        body: JSON.stringify({ postcode }),
      });

      if (currentRequest !== requestId) return;

      if (response.status === 429) {
        latestReason = "";
        latestMessage = "";
        hideCheck();
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (currentRequest !== requestId) return;

      if (!response.ok && response.status !== 200) {
        latestReason = "lookup_unavailable";
        latestMessage = "";
        hideCheck();
        return;
      }

      renderResult(data);
    } catch (error) {
      if (currentRequest !== requestId) return;
      latestReason = "lookup_unavailable";
      latestMessage = "";
      hideCheck();
    }
  }

  function scheduleCheck() {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(checkPostcode, 400);
  }

  postcodeInput.addEventListener("input", scheduleCheck);
  postcodeInput.addEventListener("change", checkPostcode);
  postcodeInput.addEventListener("blur", checkPostcode);

  if (savedAddressSelect) {
    savedAddressSelect.addEventListener("change", function () {
      window.setTimeout(checkPostcode, 0);
    });
  }

  document.querySelectorAll('input[name="fulfilmentMethod"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (selectedFulfilment() === "click_collect") {
        hideCheck();
        clearPayBlock();
      } else {
        checkPostcode();
      }
    });
  });

  if (switchBtn) {
    switchBtn.addEventListener("click", function () {
      if (!collectRadio) return;
      collectRadio.checked = true;
      collectRadio.dispatchEvent(new Event("change", { bubbles: true }));
      hideCheck();
      clearPayBlock();
    });
  }

  form.addEventListener("submit", function (event) {
    if (selectedFulfilment() !== "delivery" || !blockingReason()) return;
    event.preventDefault();
    showPayBlock(latestMessage);
    wrap.hidden = false;
    if (postcodeInput) postcodeInput.focus();
  });

  if (String(postcodeInput.value || "").trim()) {
    checkPostcode();
  }
})();
