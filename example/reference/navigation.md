---
title: Navigation
description: How index.yml becomes the header buttons, tabs and side nav.
---

# Navigation

`index.yml` holds the navigation tree. Each node in `items` has a `name`, an
optional `href` (a page path, without `.md`) and optional nested `items`. A
node without an `href` links to the first page below it.

## Two layers {#two-layers}

By default the top level of `items` becomes the tab row under the header, and
everything below it the side nav:

```yaml
items:
  - name: Guides            # tab
    items:
      - name: Introduction  # side nav
        href: /guides/intro
```

## Three layers {#three-layers}

Set `header_nav: true` to add a layer above the tabs. The top level becomes
buttons in the site header, between the logo and search; the second level
becomes the tabs, and the rest the side nav. This wiki uses it:

```yaml
header_nav: true
items:
  - name: Docs                # header button
    items:
      - name: Guides          # tab
        items:
          - name: Getting started  # side nav
            href: /guides/getting-started
```

A header button with no nested `items`, like **Home** here, links straight to
its page and appears in the tab row as its own single tab, so the tab row is
always there.

> [!NOTE]
> On small screens the header buttons and tabs are hidden, and both appear at
> the top of the navigation drawer instead.
