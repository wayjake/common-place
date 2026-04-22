# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

This repo has two halves:

- `content/` — the actual 30-day content plan, written as markdown. `README.md` is the index, `week-1..4.md` are week summaries, and `days/day-01.md..day-30.md` are the per-day posts (reels, carousels, 7-second posts). Each day follows a 5-part reel framework: hook → their problem → the teach → your proof → open loop → tangible takeaway. Two sibling directories:
  - `content/graph/` — hand-curated index of themes and references that recur across the plan (see the Content graph section below).
  - `content/<tenant>/suggestions/<day-slug>/*.md` — editing notes / alt-angle proposals for a specific day, rendered in the viewer's right-rail.
- `viewer/` — a React Router v7 (framework mode, SSR) app that reads the `content/` markdown at build/import time and renders it as a browsable site.

The two are coupled: the viewer reaches *out of its own tree* via `import.meta.glob("../../../content/...")` in `viewer/app/lib/content.ts` to bundle the markdown. Moving or renaming `content/` files will break the viewer unless those globs and the slug/number parsing are updated.

## Viewer commands

Run from `viewer/`:

- `npm run build` — production build (outputs to `viewer/build/{client,server}`)
- `npm run start` — serve the production build via `react-router-serve`
- `npm run typecheck` — runs `react-router typegen` then `tsc`. Use this to verify types; there is no test suite.

Dev server (`npm run dev`) is typically already running — don't start it yourself.

## Viewer architecture

- **Routing** — `viewer/app/routes.ts` is the source of truth (React Router v7 framework mode). It wraps routes in a `shell.tsx` layout: `index` (home/README), `graph`, `week/:slug`, and `day/:slug`. Adding or renaming a route file requires editing `routes.ts` — the filesystem alone doesn't register routes.
- **Content loading** — `viewer/app/lib/content.ts` uses Vite's `import.meta.glob(..., { query: "?raw", eager: true })` to pull markdown as raw strings at build time. `DaySummary`/`WeekSummary` types are derived by parsing the filename slug (`day-07` → number 7) and extracting the first `# heading` from the body. `weekForDayNumber` hardcodes the day→week mapping (1–7 → week-1, etc.); if the plan's structure changes, update that function.
- **Rendering** — `components/markdown.tsx` wraps `react-markdown` with `remark-gfm`; `components/sidebar.tsx` drives navigation from `listWeeks()`/`listDays()`.
- **Styling** — Tailwind v4 via `@tailwindcss/vite` plugin, plus `@tailwindcss/typography` for prose. No separate `tailwind.config`; configuration lives in `app.css`.

## Conventions for editing content

The `content/README.md` documents voice rules that apply to all markdown in `content/`:

- Sentence case (except titles).
- No em dashes.
- No contrasting framing ("not X, but Y"), no engagement bait, no false suspense.
- Conversational, specific, story-driven hooks.

When editing a day file, preserve the 5-part reel framework section headings — the viewer renders them as-is, but more importantly, downstream content production depends on that structure.

## Proposing content changes

When the user asks for a reframe, alt angle, or rewrite of a day's content (hook, caption, on-screen text, script beats, etc.), **do not edit the day file in place**. Promote the change into the content-driven suggestion structure so it surfaces in the viewer's right-rail and the user can accept/reject it there.

Create a new file at `content/<tenant>/suggestions/<day-slug>/<short-kebab-slug>.md` with this frontmatter:

```markdown
---
target: [hook, caption, on-screen-text, ...]   # which day sections the suggestion touches
title: Short imperative title
summary: One-sentence hook for the right-rail card
status: open                                    # open | applied | rejected
---

Body: what's changing and why, followed by the proposed draft copy under clear subheadings.
```

See `content/becca/suggestions/day-01/` for reference examples. Only edit the day file directly if the user explicitly says to apply or merge the suggestion — otherwise leave the day file alone and let the suggestion flow through the viewer.

## Content graph

`content/graph/` holds a hand-curated index of the themes and references running through the plan, as markdown files with YAML frontmatter. `content/graph/README.md` documents the file format; the viewer's `/graph` route renders it as a force-directed visualization, and day/week pages show a "Themes · References" strip linking into it.

**Whenever adding, editing, or renaming nodes in `content/graph/` — or after adding a new day/week — follow [`.claude/skills/graph-curation/SKILL.md`](.claude/skills/graph-curation/SKILL.md).** It covers when to create vs. merge vs. split nodes, naming rules, membership criteria, and sanity checks. Skipping it produces drift fast.
