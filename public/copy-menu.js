// Drives the "Copy" dropdown pinned to the top of <main> (markup in
// render.ts): open/close, outside-click and Escape dismissal, and the
// "Copy page" item's clipboard write — the one thing here a plain <a href>
// can't do on its own ("View as Markdown"/"Open in ChatGPT"/"Open in
// Claude" are real links and need no JS at all). Alongside search.js, this
// is the only other script the site ships.
(() => {
  const trigger = document.getElementById("copy-menu-open");
  const menu = document.getElementById("copy-menu-list");
  const copyBtn = document.getElementById("copy-menu-copy");
  if (!(trigger instanceof HTMLButtonElement) || !menu || !(copyBtn instanceof HTMLButtonElement)) return;

  function close() {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  }

  function open() {
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
  }

  trigger.addEventListener("click", () => (menu.hidden ? open() : close()));

  // "Open in ChatGPT"/"Open in Claude" are plain <a target="_blank"> links
  // (worker.ts never sees these — they navigate straight to chatgpt.com/
  // claude.ai) so this is the only way to log them at all. sendBeacon fires
  // the request before the new tab's navigation can race it; fetch+keepalive
  // is the fallback for the rare browser without sendBeacon.
  function track(event) {
    const payload = JSON.stringify({ event, path: location.pathname });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/track", { method: "POST", body: payload, keepalive: true });
    }
  }
  document.getElementById("copy-menu-chatgpt")?.addEventListener("click", () => track("chatgpt_click"));
  document.getElementById("copy-menu-claude")?.addEventListener("click", () => track("claude_click"));

  // Outside click and Escape both dismiss — there's no native <dialog>/
  // <details> light-dismiss to lean on here, since the menu has to stay a
  // plain absolutely-positioned panel (a <dialog> would bring a backdrop we
  // don't want on a corner dropdown).
  document.addEventListener("click", (event) => {
    if (menu.hidden) return;
    if (event.target instanceof Node && (trigger.contains(event.target) || menu.contains(event.target))) return;
    close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      close();
      trigger.focus();
    }
  });

  // Copies the page's raw markdown — the exact bytes /*.md serves — to the
  // clipboard, with a brief "Copied!" swap on the item's own title as
  // feedback before the menu closes.
  const titleEl = copyBtn.querySelector(".copy-menu-item-title");
  copyBtn.addEventListener("click", async () => {
    const href = copyBtn.dataset.mdHref;
    if (!href || !titleEl) return;
    const original = titleEl.textContent;
    try {
      const res = await fetch(href);
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      titleEl.textContent = "Copied!";
    } catch {
      titleEl.textContent = "Copy failed";
    } finally {
      setTimeout(() => {
        titleEl.textContent = original;
        close();
      }, 900);
    }
  });
})();
