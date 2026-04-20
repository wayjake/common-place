import { Link } from "react-router";
import type { GraphNode } from "~/lib/graph";
import type { Tenant } from "~/lib/tenants";

export function PageHeader({
  tenant,
  title,
  themes,
  references,
}: {
  tenant: Tenant;
  title: string;
  themes: GraphNode[];
  references: GraphNode[];
}) {
  const hasMeta = themes.length > 0 || references.length > 0;
  return (
    <header className="mb-10">
      <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-tight text-ink dark:text-gray-50">
        {title}
      </h1>
      {hasMeta && (
        <dl className="mt-6 space-y-1.5 text-sm">
          {themes.length > 0 && (
            <MetaRow tenant={tenant} label="Themes" nodes={themes} />
          )}
          {references.length > 0 && (
            <MetaRow tenant={tenant} label="References" nodes={references} />
          )}
        </dl>
      )}
    </header>
  );
}

function MetaRow({
  tenant,
  label,
  nodes,
}: {
  tenant: Tenant;
  label: string;
  nodes: GraphNode[];
}) {
  const isThemes = label === "Themes";
  const chipClass = isThemes
    ? "bg-ink/10 text-ink hover:bg-ink/20 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
    : "bg-accent/10 text-accent hover:bg-accent/20 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700";
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <dt className="w-24 shrink-0 text-xs uppercase tracking-wider text-ink/50 dark:text-gray-400">
        {label}
      </dt>
      <dd className="flex flex-wrap gap-1.5">
        {nodes.map((n) => (
          <Link
            key={n.slug}
            to={`/${tenant.slug}/graph#${n.slug}`}
            className={`px-2 py-0.5 rounded-md no-underline ${chipClass}`}
          >
            {n.name}
          </Link>
        ))}
      </dd>
    </div>
  );
}
