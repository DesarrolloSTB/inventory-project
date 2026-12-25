# ADR-0009: Tailwind + shadcn/ui as the Design System, Chakra UI and MUI isolated

| Field | Value |
| --- | --- |
| Status | Proposed |
| Date | 2026-12-03 |
| Jira | [IP-26](https://brunosapedro123.atlassian.net/browse/IP-26) (epic IP-6) |
| Owner | Architect |
| Course requirement | Unit 1: Tailwind CSS, Chakra UI and Material UI; Unit 5: Design System, dark mode, mobile-first, accessibility |
| Confluence | *4. Decisions (ADR) > 4.9 ADR-0009 — Design System* |
| Related | ADR-0005 (theme in `ui-store`), IP-12 (wireframes and tokens), IP-29 (layout and Design System), IP-34 (Chakra and MUI demos) |

## Context

The course asks us to use **Tailwind CSS**, **Chakra UI** and **Material UI**. It also allows
independent comparison modules, as long as each library solves the same kind of need. Unit 5 asks
for a small **Design System**, **dark mode**, **mobile-first** layout and **accessibility**.

If the main app mixes three UI libraries, we get three theme systems, three ways to style a button,
larger bundles and screens that do not look the same.

## Decision

### Core app: Tailwind CSS v4 + shadcn/ui

- **Design tokens** are CSS variables in `src/app/globals.css`, exposed to Tailwind with the v4
  `@theme` block. There is one set of values for light mode and one for dark mode (`.dark` class).
- **Components** come from shadcn/ui (built on Radix UI primitives, accessible by default) and are
  copied into `src/components/ui/`. We own the code and style it only with our tokens.
- Base components for IP-29: `Button`, `Input`, `Label`, `Select`, `Dialog`, `Table`, `Toast`, `Skeleton`.
- **Dark mode:** the `ui-store` (ADR-0005) keeps the theme and saves it with `persist`; the layout
  adds or removes the `.dark` class on `<html>`.
- **Mobile-first:** styles start for small screens and grow with Tailwind breakpoints (`sm`, `md`, `lg`).

Token groups (values defined in IP-12, `docs/design/ui-ux.md`):

| Group | Examples |
| --- | --- |
| Color | `--color-background`, `--color-foreground`, `--color-primary`, `--color-muted`, `--color-destructive`, `--color-success`, `--color-warning` (light and dark) |
| Typography | font family, sizes `xs` to `2xl`, weights |
| Spacing | Tailwind 4 px scale |
| Radius | `--radius-sm`, `--radius-md`, `--radius-lg` |

Accessibility rules for every component: text contrast of at least 4.5:1, a label for every input,
visible focus ring, full keyboard use, and messages that do not rely on color only.

### Comparison modules: Chakra UI and MUI, isolated

| Route | Library | What it shows | Jira |
| --- | --- | --- | --- |
| `/lab/chakra` | Chakra UI | Product card and low-stock alert | IP-34 |
| `/lab/mui` | Material UI | Supplier table with an MUI theme that uses our colors | IP-34 |

- Each library's provider lives **only** in its own `src/app/lab/<library>/layout.tsx`. The rest of
  the app never imports Chakra or MUI.
- Both demos use real data from the API.
- IP-34 writes [`docs/design/ui-libraries-evaluation.md`](../design/ui-libraries-evaluation.md): shadcn/ui vs Chakra vs MUI in one short table
  (customization with our tokens, accessibility, bundle size, effort).

## Alternatives considered

| Alternative | Why we did not choose it |
| --- | --- |
| Mix Tailwind, Chakra and MUI in the main screens | Three theme systems, inconsistent look, bigger bundle, harder dark mode |
| MUI as the main library | Strong components but its Material look is hard to bend to our tokens; heavier runtime styling |
| Chakra UI as the main library | Good DX, but its styling engine overlaps with Tailwind, which the course also asks for |
| Tailwind only, components from scratch | More work and more risk of accessibility mistakes; shadcn/ui gives accessible Radix bases |
| A separate Design System package | Too much setup for a small app (see ADR-0001) |

## Consequences

- Positive: one look and one theme for the whole app; dark mode works from the tokens.
- Positive: shadcn/ui code lives in our repo, so it can be explained and changed in the defense.
- Positive: Chakra and MUI are still shown and evaluated, as the course asks, without affecting the core.
- Negative: shadcn/ui components are copied, so updates are manual (acceptable for a short project).
- Negative: Chakra and MUI add weight, but only to the `/lab/*` routes.
- Review check: an import of `@chakra-ui/*` or `@mui/*` outside `src/app/lab/` is rejected. ESLint checks it since IP-34 (`apps/web/eslint.config.mjs`).

## Checklist

- [x] Registered in `docs/adr/decision-log.md`
- [ ] Reviewed in the Sprint 1 retro
- [ ] Status changed to Accepted
