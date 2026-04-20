import { data } from "react-router";
import { Markdown } from "~/components/markdown";
import { PageHeader } from "~/components/page-header";
import { getWeek, stripFirstHeading } from "~/lib/content";
import { getGraphForContent } from "~/lib/graph";
import { getTenant } from "~/lib/tenants";
import type { Route } from "./+types/week";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  return [{ title: `${data.meta.title} — ${data.tenant.name}` }];
}

export async function loader({ params }: Route.LoaderArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });
  const week = getWeek(tenant.slug, params.slug);
  if (!week) throw data("Week not found", { status: 404 });
  return {
    tenant,
    ...week,
    graph: getGraphForContent(tenant.slug, params.slug),
  };
}

export default function Week({ loaderData }: Route.ComponentProps) {
  const { tenant, body, meta, graph } = loaderData;
  return (
    <>
      <PageHeader
        tenant={tenant}
        title={meta.title}
        themes={graph.themes}
        references={graph.references}
      />
      <Markdown>{stripFirstHeading(body)}</Markdown>
    </>
  );
}
