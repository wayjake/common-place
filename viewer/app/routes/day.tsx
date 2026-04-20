import { data, Link } from "react-router";
import { Markdown } from "~/components/markdown";
import { PageHeader } from "~/components/page-header";
import { getDay, listDays, stripFirstHeading } from "~/lib/content";
import { getGraphForContent } from "~/lib/graph";
import { getSuggestionsForDay } from "~/lib/suggestions";
import { getTenant } from "~/lib/tenants";
import type { Route } from "./+types/day";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  return [{ title: `${data.meta.title} — ${data.tenant.name}` }];
}

export async function loader({ params }: Route.LoaderArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });
  const day = getDay(tenant.slug, params.slug);
  if (!day) throw data("Day not found", { status: 404 });
  const all = listDays(tenant.slug);
  const i = all.findIndex((d) => d.slug === params.slug);
  return {
    tenant,
    ...day,
    prev: i > 0 ? all[i - 1] : null,
    next: i >= 0 && i < all.length - 1 ? all[i + 1] : null,
    suggestions: getSuggestionsForDay(tenant.slug, params.slug),
    graph: getGraphForContent(tenant.slug, params.slug),
  };
}

export default function Day({ loaderData }: Route.ComponentProps) {
  const { tenant, body, meta, prev, next, graph } = loaderData;
  return (
    <>
      <PageHeader
        tenant={tenant}
        title={meta.title}
        themes={graph.themes}
        references={graph.references}
      />
      <Markdown>{stripFirstHeading(body)}</Markdown>
      <nav className="mt-16 pt-8 border-t border-gray-200 dark:border-gray-800 flex justify-between text-sm">
        {prev ? (
          <Link
            to={`/${tenant.slug}/day/${prev.slug}`}
            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50"
          >
            ← Day {prev.number}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            to={`/${tenant.slug}/day/${next.slug}`}
            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-50"
          >
            Day {next.number} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
