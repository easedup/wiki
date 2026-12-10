// Drives the "Connect with MCP" dialog opened from the copy-menu dropdown
// (markup in page.tsx): opening/closing the native <dialog>, and each
// readonly field's click-to-copy behavior. Alongside search.js and
// copy-menu.js, this is the only other script the site ships.
(() => {
  const trigger = document.getElementById("mcp-dialog-open");
  const dialog = document.getElementById("mcp-dialog");
  const closeBtn = document.getElementById("mcp-dialog-close");
  if (!(trigger instanceof HTMLButtonElement) || !(dialog instanceof HTMLDialogElement) || !(closeBtn instanceof HTMLButtonElement)) return;

  trigger.addEventListener("click", () => {
    // The trigger lives inside the copy-menu dropdown itself — opening the
    // dialog on top of it doesn't dismiss it (it's not an outside click),
    // so close it by hand rather than leaving it hidden underneath.
    const menu = document.getElementById("copy-menu-list");
    const menuTrigger = document.getElementById("copy-menu-open");
    if (menu) menu.hidden = true;
    if (menuTrigger) menuTrigger.setAttribute("aria-expanded", "false");
    dialog.showModal();
  });

  closeBtn.addEventListener("click", () => dialog.close());

  // Native <dialog> light-dismiss: a click landing on the <dialog> element
  // itself (its ::backdrop-covered area, not any child) is a click outside
  // the panel.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Each field is a readonly <input> specifically so clicking it copies —
  // no separate "Copy" button to find. Feedback is a brief "Copied!" swap
  // on the field's own label, same convention as copy-menu.js's "Copy page".
  for (const input of dialog.querySelectorAll("input[data-copy]")) {
    if (!(input instanceof HTMLInputElement)) continue;
    const label = input.closest(".mcp-dialog-field")?.querySelector(".mcp-dialog-label");
    input.addEventListener("click", async () => {
      input.select();
      const original = label?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(input.value);
        if (label) label.textContent = "Copied!";
      } catch {
        if (label) label.textContent = "Copy failed";
      } finally {
        setTimeout(() => {
          if (label) label.textContent = original;
        }, 900);
      }
    });
  }
})();
