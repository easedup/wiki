// WebMCP: exposes this page's search as a tool an in-browser AI agent can
// call directly, via the same GET /api/search?q=... endpoint public/search.js
// already drives for the human search dialog. No-ops entirely in browsers
// without the API (feature-detected, not polyfilled) — see
// webmachinelearning.github.io/webmcp.
(() => {
  if (!("modelContext" in navigator)) return;

  navigator.modelContext.registerTool({
    name: "search",
    description: "Semantic search over this site's content for a topic or keyword.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Topic or keyword to search for." },
      },
      required: ["query"],
    },
    async execute({ query }) {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error(`Search failed: ${res.status}`);
      const data = await res.json();
      return data.results ?? [];
    },
  });
})();
