// Drives the search dialog (markup in page.tsx). Everything else that
// isn't a script in public/ (nav expand/collapse, the "on this page" panel)
// is plain HTML/CSS. Served
// as a static asset (see wrangler.jsonc's `assets` binding), same as
// style.css, so it never touches worker.ts.
//
// Query goes to GET /api/search?q=... (worker.ts -> mcp-tools.ts's
// searchJson), which runs the exact same Cloudflare AI Search call as the
// MCP `search` tool, just returned as JSON instead of markdown.
(() => {
  const dialog = document.getElementById("search-dialog");
  // Two triggers share this one dialog: the desktop side-panel's
  // `.search-trigger` and, on mobile (render.ts's `.mobile-header`, hidden
  // on desktop — see style.css), a second icon-only button next to the
  // burger menu, since the folded left panel drops search from its content.
  const openBtns = document.querySelectorAll(".search-open");
  const closeBtn = document.getElementById("search-close");
  const input = document.getElementById("search-query");
  const results = document.getElementById("search-results");
  if (!(dialog instanceof HTMLDialogElement) || openBtns.length === 0 || !closeBtn || !(input instanceof HTMLInputElement) || !results) return;

  function open() {
    dialog.showModal();
    input.value = "";
    results.replaceChildren();
    input.focus();
  }

  openBtns.forEach((btn) => btn.addEventListener("click", open));
  closeBtn.addEventListener("click", () => dialog.close());

  // Click on the backdrop (the <dialog> element's own padding box, outside
  // its content) closes it — matches native <dialog> convention.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Global "/" opens search from anywhere on the page, unless the user is
  // already typing into some other field.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || dialog.open) return;
    const tag = document.activeElement instanceof HTMLElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    event.preventDefault();
    open();
  });

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  // "/guides/intro" -> "guides › intro" — same path the result links
  // to, just broken into readable segments since results carry no title
  // (fetching frontmatter for every hit isn't worth the extra R2 reads).
  function readableLabel(path) {
    return (
      path
        .replace(/^\//, "")
        .split("/")
        .join(" › ")
        .replace(/-/g, " ") || "Home"
    );
  }

  const EMPTY_CLASS = "px-3 py-[0.85rem] text-[0.85rem] text-mute-1";
  const LINK_CLASS = "block rounded-md px-3 py-[0.6rem] text-ink no-underline hover:bg-paper-2 focus-visible:bg-paper-2";
  const TITLE_CLASS = "block text-[0.9rem] font-bold capitalize";
  const PREVIEW_CLASS = "mt-[0.15rem] line-clamp-2 text-[0.82rem] leading-[1.4] text-mute-1";

  function render(hits) {
    if (hits.length === 0) {
      results.innerHTML = `<li class="${EMPTY_CLASS}">No results. Try different or fewer words, or browse the navigation.</li>`;
      return;
    }
    results.innerHTML = hits
      .map((hit) => {
        // hit.anchor is only set when the matched chunk's heading carried an
        // explicit {#id} (mcp-tools.ts) — i.e. exactly when render.ts gave
        // the rendered page's <h#> that same id, so the fragment actually
        // lands on the right heading instead of just the top of the page.
        const href = hit.anchor ? `${hit.path}#${hit.anchor}` : hit.path;
        return (
          `<li><a class="${LINK_CLASS}" href="${escapeHtml(href)}">` +
          `<span class="${TITLE_CLASS}">${escapeHtml(readableLabel(hit.path))}</span>` +
          (hit.preview ? `<span class="${PREVIEW_CLASS}">${escapeHtml(hit.preview)}</span>` : "") +
          `</a></li>`
        );
      })
      .join("");
  }

  let debounceTimer;
  let controller;
  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();
    if (!query) {
      results.replaceChildren();
      return;
    }
    debounceTimer = setTimeout(async () => {
      controller?.abort();
      controller = new AbortController();
      results.innerHTML = `<li class="${EMPTY_CLASS}">Searching…</li>`;
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`search ${res.status}`);
        const data = await res.json();
        render(data.results ?? []);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        results.innerHTML = `<li class="${EMPTY_CLASS}">Search isn't working right now. Try again shortly, or browse the navigation.</li>`;
      }
    }, 250);
  });
})();
