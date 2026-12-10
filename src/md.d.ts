// Matches wrangler.jsonc's `rules` entry, which bundles *.md as Text modules.
declare module "*.md" {
  const content: string;
  export default content;
}
