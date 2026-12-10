// Drives the mobile burger menu (markup in page.tsx): opens `.side-panel`
// itself as an off-canvas drawer — same brand + nav markup the desktop
// layout already renders, just repositioned by Tailwind utilities at this
// width (its `.search-trigger` is hidden by those utilities too, per the
// "same content but not the search" requirement — the mobile header's own
// search button is wired separately, in search.js). One of three scripts
// this site ships (the others are search.js and copy-menu.js).
//
// The drawer is a fixed-position panel translated off-screen by default
// (`-translate-x-full` in page.tsx); "open" toggles that for
// `translate-x-0` and reveals the backdrop by toggling Tailwind's `hidden`
// utility — no bespoke `.is-open` class needed.
(() => {
  const toggle = document.getElementById("mobile-nav-open");
  const closeButton = document.getElementById("mobile-nav-close");
  const panel = document.getElementById("side-panel");
  const backdrop = document.getElementById("nav-backdrop");
  if (!(toggle instanceof HTMLButtonElement) || !panel || !backdrop) return;

  function isOpen() {
    return !panel.classList.contains("-translate-x-full");
  }

  function close() {
    panel.classList.add("-translate-x-full");
    panel.classList.remove("translate-x-0");
    backdrop.classList.add("hidden");
    toggle.setAttribute("aria-expanded", "false");
  }

  function open() {
    panel.classList.remove("-translate-x-full");
    panel.classList.add("translate-x-0");
    backdrop.classList.remove("hidden");
    toggle.setAttribute("aria-expanded", "true");
  }

  toggle.addEventListener("click", () => (isOpen() ? close() : open()));
  backdrop.addEventListener("click", close);
  closeButton?.addEventListener("click", () => {
    close();
    toggle.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      close();
      toggle.focus();
    }
  });

  // A nav link click navigates to a full new page, so the drawer's open
  // state wouldn't otherwise matter — except back/forward cache can restore
  // this exact DOM state (drawer still open) without a fresh render, so
  // close explicitly rather than relying on the navigation to reset it.
  panel.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) close();
  });
})();
