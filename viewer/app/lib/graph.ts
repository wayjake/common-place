import { asArray, asString, parseFrontmatter } from "./frontmatter";

const themeModules = import.meta.glob(
  "../../../content/*/graph/themes/*.md",
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

const referenceModules = import.meta.glob(
  "../../../content/*/graph/references/*.md",
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

export type GraphNodeType = "theme" | "reference";

export type GraphNode = {
  slug: string;
  type: GraphNodeType;
  name: string;
  description: string;
  content: string[];
};

function slugFromPath(path: string): string {
  const file = path.split("/").pop() ?? "";
  return file.replace(/\.md$/, "");
}

function tenantFromPath(path: string): string {
  const match = path.match(/\/content\/([^/]+)\//);
  return match ? match[1] : "";
}

function parseNode(
  path: string,
  raw: string,
  fallbackType: GraphNodeType,
): GraphNode {
  const slug = slugFromPath(path);
  const { meta, body } = parseFrontmatter(raw);
  const declaredType = asString(meta.type);
  const type: GraphNodeType =
    declaredType === "theme" || declaredType === "reference"
      ? declaredType
      : fallbackType;
  return {
    slug,
    type,
    name: asString(meta.name) || slug,
    description: body.trim(),
    content: asArray(meta.content),
  };
}

const _themesByTenant = new Map<string, GraphNode[]>();
const _referencesByTenant = new Map<string, GraphNode[]>();

export function listThemes(tenant: string): GraphNode[] {
  const cached = _themesByTenant.get(tenant);
  if (cached) return cached;
  const themes = Object.entries(themeModules)
    .filter(([path]) => tenantFromPath(path) === tenant)
    .map(([path, raw]) => parseNode(path, raw, "theme"))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  _themesByTenant.set(tenant, themes);
  return themes;
}

export function listReferences(tenant: string): GraphNode[] {
  const cached = _referencesByTenant.get(tenant);
  if (cached) return cached;
  const references = Object.entries(referenceModules)
    .filter(([path]) => tenantFromPath(path) === tenant)
    .map(([path, raw]) => parseNode(path, raw, "reference"))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  _referencesByTenant.set(tenant, references);
  return references;
}

export function listNodes(tenant: string): GraphNode[] {
  return [...listThemes(tenant), ...listReferences(tenant)];
}

export function getNode(
  tenant: string,
  slug: string,
  type?: GraphNodeType,
): GraphNode | null {
  const pools: GraphNode[] =
    type === "theme"
      ? listThemes(tenant)
      : type === "reference"
        ? listReferences(tenant)
        : listNodes(tenant);
  return pools.find((n) => n.slug === slug) ?? null;
}

export function getGraphForContent(
  tenant: string,
  contentSlug: string,
): {
  themes: GraphNode[];
  references: GraphNode[];
} {
  const match = (n: GraphNode) => n.content.includes(contentSlug);
  return {
    themes: listThemes(tenant).filter(match),
    references: listReferences(tenant).filter(match),
  };
}

export function getContentForNode(
  tenant: string,
  slug: string,
  type?: GraphNodeType,
): string[] {
  return getNode(tenant, slug, type)?.content ?? [];
}

export function relatedContent(
  tenant: string,
  contentSlug: string,
): { slug: string; sharedThemes: string[]; sharedReferences: string[] }[] {
  const { themes, references } = getGraphForContent(tenant, contentSlug);
  const buckets = new Map<
    string,
    { sharedThemes: Set<string>; sharedReferences: Set<string> }
  >();

  for (const t of themes) {
    for (const c of t.content) {
      if (c === contentSlug) continue;
      if (!buckets.has(c))
        buckets.set(c, {
          sharedThemes: new Set(),
          sharedReferences: new Set(),
        });
      buckets.get(c)!.sharedThemes.add(t.slug);
    }
  }
  for (const r of references) {
    for (const c of r.content) {
      if (c === contentSlug) continue;
      if (!buckets.has(c))
        buckets.set(c, {
          sharedThemes: new Set(),
          sharedReferences: new Set(),
        });
      buckets.get(c)!.sharedReferences.add(r.slug);
    }
  }

  return Array.from(buckets.entries()).map(([slug, sets]) => ({
    slug,
    sharedThemes: Array.from(sets.sharedThemes),
    sharedReferences: Array.from(sets.sharedReferences),
  }));
}
