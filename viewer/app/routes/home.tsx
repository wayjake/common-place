import { data } from "react-router";
import { Markdown } from "~/components/markdown";
import { getReadme } from "~/lib/content";
import { getTenant } from "~/lib/tenants";
import type { Route } from "./+types/home";

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  return [
    { title: data.tenant.name },
    { name: "description", content: data.tenant.tagline },
  ];
}

export async function loader({ params }: Route.LoaderArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });
  const readme = getReadme(tenant.slug);
  if (!readme) throw data("Readme not found", { status: 404 });
  return { tenant, ...readme };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return <Markdown>{loaderData.body}</Markdown>;
}
