// auto remove after 5 seconds
document.querySelectorAll(".flash").forEach((flash) => {
  setTimeout(() => {
    removeFlash(flash);
  }, 5000);
});

function closeFlash(btn) {
  const flash = btn.parentElement;
  removeFlash(flash);
}

function removeFlash(flash) {
  flash.style.animation = "slideOut 0.4s ease forwards";

  setTimeout(() => {
    flash.remove();
  }, 900);
}

document.querySelectorAll(".pw-toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.getAttribute("data-target"));
    if (!input) return;

    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.classList.toggle("is-visible", show);
    btn.setAttribute("aria-pressed", show ? "true" : "false");
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
});
