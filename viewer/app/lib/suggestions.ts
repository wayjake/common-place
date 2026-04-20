import { asArray, asString, parseFrontmatter } from "./frontmatter";

const suggestionModules = import.meta.glob(
  "../../../content/*/suggestions/**/*.md",
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

export type SuggestionStatus = "open" | "applied" | "rejected";

export type Suggestion = {
  id: string;
  daySlug: string;
  target: string[];
  title: string;
  summary: string;
  status: SuggestionStatus;
  body: string;
};

function tenantFromPath(path: string): string {
  const match = path.match(/\/content\/([^/]+)\//);
  return match ? match[1] : "";
}

export function getSuggestionsForDay(
  tenant: string,
  daySlug: string,
): Suggestion[] {
  const needle = `/suggestions/${daySlug}/`;
  return Object.entries(suggestionModules)
    .filter(
      ([path]) => tenantFromPath(path) === tenant && path.includes(needle),
    )
    .map(([path, raw]) => {
      const file = path.split("/").pop() ?? "";
      const id = file.replace(/\.md$/, "");
      const { meta, body } = parseFrontmatter(raw);
      const status = (asString(meta.status) || "open") as SuggestionStatus;
      return {
        id,
        daySlug,
        target: asArray(meta.target),
        title: asString(meta.title) || id,
        summary: asString(meta.summary),
        status: ["open", "applied", "rejected"].includes(status)
          ? status
          : "open",
        body: body.trim(),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
