/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Centralized icon management: every icon used anywhere in this app is
// exported from here — never hand-roll a new inline <svg> in a page or
// component. Sourced in this priority order (first match wins per icon):
//
//   1. Simple Icons  (simpleicons.org)   — company/product brand marks.
//   2. Lucide        (lucide.dev)        — general-purpose UI glyphs.
//   3. Tabler Icons  (tabler.io/icons)   — whatever the first two don't
//      cover, including brand marks Simple Icons has pulled after a
//      trademark takedown request (OpenAI/ChatGPT — see ChatGptIcon below)
//      and non-brand format glyphs Lucide has no equivalent for (Markdown).
//
// This app never hydrates (see page.tsx) — it only ever runs through
// renderToStaticMarkup on the server, so pulling React icon components in
// here costs nothing client-side; only the rendered <svg> markup ships.
import type { ComponentType, SVGProps } from "react";
import { Copy, ChevronDown, ExternalLink, List, Search, Menu, Plug, Smile, Meh, Frown, CheckCircle2 } from "lucide-react";
import { IconBrandOpenai, IconMarkdown } from "@tabler/icons-react";
import { siClaude } from "simple-icons/icons";

type IconProps = SVGProps<SVGSVGElement>;

// Wraps a Lucide/Tabler stroke-style icon component with this app's shared
// default: decorative by default (every icon here sits next to its own text
// label). Sizing/color is a Tailwind className passed at each call site,
// not baked in here, since it varies by where the icon is used.
function strokeIcon(Base: ComponentType<IconProps>): ComponentType<IconProps> {
  return function StrokeIcon(props: IconProps) {
    return <Base aria-hidden="true" focusable="false" {...props} />;
  };
}

// Wraps a Simple Icons entry (title + filled path data, no component of its
// own) as a component matching the stroke icons' calling convention.
function brandIcon(icon: { path: string; title: string }): ComponentType<IconProps> {
  return function BrandIcon(props: IconProps) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" role="img" aria-label={icon.title} {...props}>
        <path d={icon.path} />
      </svg>
    );
  };
}

// -- General UI — lucide.dev -------------------------------------------
export const CopyIcon = strokeIcon(Copy);
export const ChevronIcon = strokeIcon(ChevronDown);
export const ExternalIcon = strokeIcon(ExternalLink);
export const SearchIcon = strokeIcon(Search);
export const ListIcon = strokeIcon(List);
export const MenuIcon = strokeIcon(Menu);
export const PlugIcon = strokeIcon(Plug);
export const SmileIcon = strokeIcon(Smile);
export const MehIcon = strokeIcon(Meh);
export const FrownIcon = strokeIcon(Frown);
export const CheckCircleIcon = strokeIcon(CheckCircle2);

// -- Brand marks — simpleicons.org, falling back to tabler.io/icons -----
export const ClaudeIcon = brandIcon(siClaude);
// Simple Icons dropped its OpenAI mark after a trademark takedown request
// (no "openai"/"chatgpt" slug remains as of simple-icons@16); Tabler's
// brand-icons set still carries it.
export const ChatGptIcon = strokeIcon(IconBrandOpenai);

// -- Format glyphs — tabler.io/icons (Lucide has no Markdown glyph) -----
export const MarkdownIcon = strokeIcon(IconMarkdown);
