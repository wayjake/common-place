import { Link } from "react-router";
import { listTenants } from "~/lib/tenants";
import type { Route } from "./+types/tenants";

export function meta() {
  return [{ title: "Commonplace" }];
}

export async function loader() {
  return { tenants: listTenants() };
}

export default function Tenants({ loaderData }: Route.ComponentProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream dark:bg-gray-950 p-6">
      <div className="max-w-xl w-full">
        <h1 className="font-serif text-4xl mb-1 text-ink dark:text-gray-50 tracking-tight">
          Commonplace
        </h1>
        <p className="text-sm text-ink/60 dark:text-gray-400 mb-8">
          Pick a content plan to open.
        </p>
        <ul className="space-y-3">
          {loaderData.tenants.map((t) => (
            <li key={t.slug}>
              <Link
                to={`/${t.slug}`}
                className="block p-5 rounded-lg border border-ink/10 dark:border-gray-800 hover:bg-cream-warm dark:hover:bg-gray-900 no-underline transition-colors"
              >
                <div className="font-serif text-xl text-ink dark:text-gray-50">
                  {t.name}
                </div>
                <div className="text-sm text-ink/60 dark:text-gray-400 mt-1">
                  {t.tagline}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
