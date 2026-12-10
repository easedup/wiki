// Drives the "Was this helpful?" widget pinned to the bottom of the ToC
// panel (markup in page.tsx's Feedback component). Submits in two parts
// (see the /api/feedback handler in worker.ts): picking a face immediately
// fires a `stage: "rating"` beacon — fire-and-forget, so it isn't lost if
// the visitor never adds a comment — then reveals the comment box; Submit
// fires the real `stage: "final"` request (rating + comment) and, on
// success, swaps the box for a "Thank you!" line. Only the final submit is
// a plain awaited fetch (unlike copy-menu.js's off-domain click tracking)
// since that's the one the visitor waits on.
(() => {
  const root = document.getElementById("feedback");
  const ratings = document.getElementById("feedback-ratings");
  const form = document.getElementById("feedback-form");
  const comment = document.getElementById("feedback-comment");
  const submit = document.getElementById("feedback-submit");
  const thanks = document.getElementById("feedback-thanks");
  const error = document.getElementById("feedback-error");
  if (
    !root ||
    !ratings ||
    !form ||
    !(comment instanceof HTMLTextAreaElement) ||
    !(submit instanceof HTMLButtonElement) ||
    !thanks ||
    !error
  )
    return;

  let rating = null;

  ratings.addEventListener("click", (event) => {
    const button = event.target instanceof Element && event.target.closest(".feedback-rating");
    if (!(button instanceof HTMLButtonElement)) return;
    rating = button.dataset.rating;
    for (const btn of ratings.querySelectorAll(".feedback-rating")) {
      btn.setAttribute("aria-pressed", String(btn === button));
    }

    // Fire-and-forget: the rating itself shouldn't be lost just because the
    // visitor never gets to Submit. sendBeacon survives the tab closing;
    // fetch+keepalive is the fallback for the rare browser without it (same
    // pattern as copy-menu.js's off-domain click tracking).
    const payload = JSON.stringify({ rating, path: location.pathname, stage: "rating" });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/feedback", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/feedback", { method: "POST", body: payload, keepalive: true });
    }

    error.hidden = true;
    thanks.hidden = true;
    submit.disabled = false;
    form.hidden = false;
    comment.focus();
  });

  submit.addEventListener("click", async () => {
    if (!rating) return;
    submit.disabled = true;
    error.hidden = true;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating, comment: comment.value, path: location.pathname, stage: "final" }),
      });
      if (!res.ok) throw new Error(`feedback ${res.status}`);
      form.hidden = true;
      thanks.hidden = false;
    } catch {
      error.hidden = false;
      submit.disabled = false;
    }
  });
})();
