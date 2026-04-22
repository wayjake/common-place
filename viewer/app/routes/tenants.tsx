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
        <h1 className="font-serif text-6xl sm:text-7xl mb-3 text-ink dark:text-gray-50 tracking-tight leading-[1.05]">
          <span className="relative inline-block">
            <span
              aria-hidden
              className="absolute left-[-0.15em] right-[-0.15em] top-[0.18em] bottom-[0.12em] bg-accent-soft/70 dark:bg-accent-soft/55 -rotate-[1.5deg] rounded-[2px] mix-blend-multiply dark:mix-blend-screen"
              style={{
                clipPath:
                  "polygon(0.5% 8%, 99.6% 2%, 99.8% 92%, 0.2% 96%, 0% 50%)",
              }}
            />
            <span className="relative">Commonplace</span>
          </span>
        </h1>
        <p className="text-base text-ink/60 dark:text-gray-400 mb-10 pl-1">
          Pick a content plan to open.
        </p>
        <ul className="space-y-4">
          {loaderData.tenants.map((t, i) => (
            <li key={t.slug}>
              <Link
                to={`/${t.slug}`}
                className="group relative block p-5 pl-6 rounded-lg border border-ink/10 dark:border-gray-800 bg-cream-warm/40 dark:bg-gray-900/30 hover:bg-cream-warm dark:hover:bg-gray-900 hover:border-ink/25 dark:hover:border-gray-700 hover:-translate-y-0.5 hover:shadow-sm no-underline transition-all"
              >
                <span
                  aria-hidden
                  className={`absolute left-0 top-4 bottom-4 w-1 rounded-r ${
                    i % 2 === 0 ? "bg-accent" : "bg-mint"
                  } opacity-70 group-hover:opacity-100 transition-opacity`}
                />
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
