import { Outlet, data } from "react-router";
import { Sidebar } from "~/components/sidebar";
import { SuggestionsRail } from "~/components/suggestions-rail";
import { TopBar } from "~/components/top-bar";
import { listWeeks } from "~/lib/content";
import { getTenant } from "~/lib/tenants";
import type { Route } from "./+types/shell";

export async function loader({ params }: Route.LoaderArgs) {
  const tenant = getTenant(params.tenant ?? "");
  if (!tenant) throw data("Tenant not found", { status: 404 });
  return { tenant, weeks: listWeeks(tenant.slug) };
}

export default function Shell({ loaderData }: Route.ComponentProps) {
  const { tenant, weeks } = loaderData;
  return (
    <div className="min-h-screen flex flex-col text-gray-900 dark:text-gray-100">
      <TopBar tenant={tenant} />
      <div className="flex-1 flex flex-col md:flex-row">
        <Sidebar tenant={tenant} weeks={weeks} />
        <main className="flex-1 min-w-0 flex">
          <div className="flex-1 min-w-0">
            <div className="max-w-3xl mx-auto px-6 py-12 md:py-16">
              <Outlet />
            </div>
          </div>
          <SuggestionsRail />
        </main>
      </div>
    </div>
  );
}
