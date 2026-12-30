# 0005 — Neural network designer: themes and the theory's languages

Status: **accepted, applied**. Date: 2026-12-30.

Behaviour of the page: [`../ui-ux/neural-network-designer.md`](../ui-ux/neural-network-designer.md).
Model and scope: [ADR 0003](0003-neural-network-designer.md).

## Context

The owner asked for several looks of the designer, and for the Theory tab in Russian as well as
English.

## Decisions

### Four themes on one layout

Original (the page as it was), Academic (book typesetting), Friendly, and Professional (a developer's
tool, on dark navy rather than black). The owner kept Academic and Professional as separate themes. A
theme is a `data-nn-theme` attribute on the root element: CSS variables and a few scoped rules for
type, lines and button chrome. No layout is duplicated, and drawing geometry does not depend on the
theme.

### Colour keeps its meaning

Given data is violet and computed values are yellow or amber in every theme. The three added themes
have fixed palettes and do not follow the system's light or dark; Original still does.

### Variables are marked in the markup

The names of variables are wrapped in `.nn-var` elements in every theme, so that a theme can slant
them with CSS alone.

### Preferences are kept apart from the network

Theme and language are stored under `nnDesignerPrefs`, so **Reset** leaves them. A theme's fonts are
fetched from Google Fonts only once it is chosen, so Original asks for nothing extra.

### The language switch covers the Theory tab only

The Designer stays in English.
