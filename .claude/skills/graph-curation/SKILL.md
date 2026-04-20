---
name: graph-curation
description: Use this skill whenever adding, editing, renaming, or removing nodes in content/graph/ (themes and references), or after adding a new day/week to the content plan. Keeps naming, membership, and structure consistent across the graph.
---

# Graph curation

The graph lives at `content/graph/` and has two kinds of nodes: **themes** (abstract, recurring frames) and **references** (concrete, recurring facts or anchors). Each node is one markdown file with frontmatter listing which content touches it. Source of truth is the node file, not the day/week markdown.

## When to create a new node

- **Theme** — a recurring frame/idea that already appears (or is very likely to appear) in **two or more** pieces of content. Example: `decision-fatigue`, `infrastructure-is-the-work`.
- **Reference** — a concrete detail, anchor, proof point, or phrase that recurs or will be cited again. Example: `same-breakfast`, `routine-streak`, `phone-across-room`.

Prefer **not** creating a node for a one-off. Wait for the second occurrence; single-member nodes dilute the graph. Exception: credibility anchors (e.g. business-scale proof points) that seed themselves for future reuse.

## Naming

**Themes** — concept-level and generic enough to survive content changes. The name should read like a sentence fragment that states the frame: "Pre-decided, not disciplined", "Momentum over motivation". Avoid academic jargon.

**References** — usually specific (e.g. `4-50am-wakeup`, `phone-across-room`) because specificity is the anchor. But when the *pattern* is the point, keep the name generic — `routine-streak` instead of `749-day-routine-streak`, so the node doesn't go stale when the number changes.

**Slug** — kebab-case of the name, short. Matches the filename minus `.md`.

## Membership rules (the `content:` array)

- Tag only where the theme or reference is **explicit** in the content. Implicit echoes dilute the signal.
- Tag a week when the theme is the week's thesis or clearly applies across the arc.
- Tag the readme (slug `readme`) only for truly pan-plan nodes.
- When in doubt: if you showed someone just this day, would they agree this node is present without prompting? If not, don't tag.

## Renaming a node

1. Delete the old file; write the new one with the updated `name` and slug (filename).
2. Rewrite the body if it cites the old name or scope.
3. Content arrays don't need changes (they point to content slugs, not to other nodes).
4. No other graph files reference each other, so no cross-file updates.

The viewer picks up the new filename on reload.

## Merging two nodes

When two nodes always co-occur and their distinction is fuzzy:

1. Pick the broader name (or make a new one that covers both).
2. Union the `content:` arrays.
3. Write a body that explicitly notes the two sub-angles inside the merged node.
4. Delete the other file.

## Splitting a node

When a node's members cleanly divide into two flavors:

1. Write the two new nodes with non-overlapping `content:` arrays.
2. Delete the original.
3. If the split is ambiguous for some members, leave them in the broader node.

## After adding a new day or week

1. Read the new content file end to end (hook, teach, proof, open loop, caption for reels; slides for carousels; on-screen + caption for 7-second posts).
2. For each existing theme (`content/graph/themes/*.md`): decide whether the new content explicitly hits it. If yes, add the new slug to `content:`.
3. Same for references.
4. If the new content introduces a frame or anchor that isn't covered and is likely to recur, create a new node.
5. Update any existing node's **body** when the new day extends its scope (e.g. a theme that was "day-07 only" now also covers day-09; rewrite the body to reflect that).

## Quick queries from terminal

- What themes touch day-08: `grep -l day-08 content/graph/themes/*.md`
- What references touch day-08: `grep -l day-08 content/graph/references/*.md`
- Read a node: `cat content/graph/themes/routine-as-system.md`
- Find single-member nodes (candidates to retire): `grep -L -E 'content:.*,' content/graph/**/*.md`
- List all node slugs by type: `ls content/graph/themes/ content/graph/references/`

## Sanity checks before finishing

- Every `content:` slug resolves to a real file (`day-XX.md`, `week-X.md`, or `README.md` → `readme`).
- No typos in slugs (compare against `content/days/` and `content/week-*.md` filenames).
- No two nodes have the same slug across themes/ and references/ (directory disambiguates, but same slug is confusing).
- Every node has a `name`, `type`, and `content` field in frontmatter.
- Body is at least one paragraph. Empty bodies are a smell.
