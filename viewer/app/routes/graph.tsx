import { data, Link, useSearchParams } from "react-router";
import { ForceGraph, type VizLink, type VizNode } from "~/components/force-graph";
import { listDays, listWeeks } from "~/lib/content";
import { listReferences, listThemes, type GraphNode } from "~/lib/graph";
import { getTenant, type Tenant } from "~/lib/tenants";
import type { Route } from "./+types/graph";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  return [{ title: `Graph — ${data.tenant.name}` }];
}

function contentHref(tenantSlug: string, slug: string): string {
  if (slug === "readme") return `/${tenantSlug}`;
  if (slug.startsWith("day-")) return `/${tenantSlug}/day/${slug}`;
  if (slug.startsWith("week-")) return `/${tenantSlug}/week/${slug}`;
  return `/${tenantSlug}`;
}

export async function loader({ params }: Route.LoaderArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });

  const themes = listThemes(tenant.slug);
  const references = listReferences(tenant.slug);
  const days = listDays(tenant.slug);
  const weeks = listWeeks(tenant.slug);

  const linkedContent = new Set<string>();
  for (const n of [...themes, ...references]) {
    for (const c of n.content) linkedContent.add(c);
  }

  const contentLabel = (slug: string): string => {
    if (slug === "readme") return "Home";
    if (slug.startsWith("day-")) {
      const d = days.find((x) => x.slug === slug);
      return d ? `Day ${d.number}` : slug;
    }
    if (slug.startsWith("week-")) {
      const w = weeks.find((x) => x.slug === slug);
      return w ? `Week ${w.number}` : slug;
    }
    return slug;
  };

  const contentType = (slug: string): "day" | "week" | "readme" => {
    if (slug === "readme") return "readme";
    if (slug.startsWith("week-")) return "week";
    return "day";
  };

  const vizNodes: VizNode[] = [
    ...themes.map((t) => ({
      id: `theme:${t.slug}`,
      label: t.name,
      type: "theme" as const,
      href: `/${tenant.slug}/graph?view=list#${t.slug}`,
    })),
    ...references.map((r) => ({
      id: `reference:${r.slug}`,
      label: r.name,
      type: "reference" as const,
      href: `/${tenant.slug}/graph?view=list#${r.slug}`,
    })),
    ...Array.from(linkedContent).map((slug) => ({
      id: `content:${slug}`,
      label: contentLabel(slug),
      type: contentType(slug),
      href: contentHref(tenant.slug, slug),
    })),
  ];

  const vizLinks: VizLink[] = [];
  for (const t of themes) {
    for (const c of t.content) {
      vizLinks.push({ source: `theme:${t.slug}`, target: `content:${c}` });
    }
  }
  for (const r of references) {
    for (const c of r.content) {
      vizLinks.push({ source: `reference:${r.slug}`, target: `content:${c}` });
    }
  }

  return {
    tenant,
    themes,
    references,
    viz: { nodes: vizNodes, links: vizLinks },
  };
}

export default function Graph({ loaderData }: Route.ComponentProps) {
  const { tenant, themes, references, viz } = loaderData;
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "list" ? "list" : "graph";

  const setView = (v: "list" | "graph") => {
    const next = new URLSearchParams(params);
    if (v === "graph") next.delete("view");
    else next.set("view", "list");
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-semibold text-gray-900 dark:text-gray-50">
          Graph
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Themes and references running through the plan.
        </p>
        <div className="mt-4 flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
          <span>
            {themes.length} theme{themes.length === 1 ? "" : "s"}
          </span>
          <span>·</span>
          <span>
            {references.length} reference{references.length === 1 ? "" : "s"}
          </span>
          <span>·</span>
          <span>
            {viz.links.length} link{viz.links.length === 1 ? "" : "s"}
          </span>
        </div>
      </header>

      <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-800 overflow-hidden text-sm">
        <ToggleButton active={view === "list"} onClick={() => setView("list")}>
          List
        </ToggleButton>
        <ToggleButton
          active={view === "graph"}
          onClick={() => setView("graph")}
        >
          Graph view
        </ToggleButton>
      </div>

      {view === "graph" ? (
        <ForceGraph nodes={viz.nodes} links={viz.links} />
      ) : (
        <div className="space-y-16">
          <Section tenant={tenant} title="Themes" nodes={themes} />
          <Section tenant={tenant} title="References" nodes={references} />
        </div>
      )}
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-1.5 ${
        active
          ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900"
          : "bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900"
      }`}
    >
      {children}
    </button>
  );
}

function Section({
  tenant,
  title,
  nodes,
}: {
  tenant: Tenant;
  title: string;
  nodes: GraphNode[];
}) {
  if (nodes.length === 0) return null;
  return (
    <section>
      <h2 className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
        {title}
      </h2>
      <div className="space-y-6">
        {nodes.map((n) => (
          <NodeCard key={n.slug} tenant={tenant} node={n} />
        ))}
      </div>
    </section>
  );
}

function NodeCard({ tenant, node }: { tenant: Tenant; node: GraphNode }) {
  return (
    <article
      id={node.slug}
      className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 p-5 scroll-mt-20"
    >
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50">
          {node.name}
        </h3>
        <code className="text-xs text-gray-500 dark:text-gray-400">
          {node.slug}
        </code>
      </div>
      {node.description && (
        <p className="mt-3 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">
          {node.description}
        </p>
      )}
      {node.content.length > 0 && (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Appears in
          </span>
          {node.content.map((c) => (
            <Link
              key={c}
              to={contentHref(tenant.slug, c)}
              className="text-sm px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 no-underline"
            >
              {c}
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}
