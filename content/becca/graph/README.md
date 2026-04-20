# Content graph

Hand-curated index that relates content (days, weeks, the readme) to the themes and references that run through it. Not generated — edit these files directly.

## Layout

- `themes/` — abstract frames. A theme is a recurring *idea* (e.g. "routine as a system, not willpower"). Slug = kebab-case.
- `references/` — concrete anchors. A reference is a recurring *fact* or detail (e.g. "749-day streak", "4:50am wakeup"). Slug = kebab-case.

## File format

Every file in `themes/` and `references/` has the same frontmatter shape:

```markdown
---
name: Human-readable label
type: theme            # or "reference"
content: [day-01, week-1]
---

Prose describing what this node means and why it matters. One or two paragraphs. Mention which content uses it and how, so future-you (or Claude Code) gets context without re-reading the source.
```

- `name` — shown in UI, used in searches. Keep short.
- `type` — `theme` or `reference`. Redundant with directory, but useful when globbing flat.
- `content` — YAML array of content slugs. Use the same slugs as filenames: `day-01`, `week-2`, `readme`.

## Using from Claude Code

- "What themes touch day-01?" → `grep -l day-01 content/graph/themes/*.md`
- "What content shares theme X with day-01?" → read `themes/X.md`, look at `content:`.
- "What's the routine-streak reference about?" → `cat content/graph/references/routine-streak.md`.

## Source of truth

Membership lives in the graph file, not in the day file. If a new day picks up an existing theme, add its slug to that theme's `content` array — don't duplicate the list anywhere else.
