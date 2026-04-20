import { NavLink } from "react-router";
import type { Tenant } from "~/lib/tenants";

export function TopBar({ tenant }: { tenant: Tenant }) {
  return (
    <header className="sticky top-0 z-10 border-b border-ink/10 dark:border-gray-800 bg-cream-warm/85 dark:bg-gray-950/80 backdrop-blur">
      <div className="flex items-center justify-between px-8 h-14">
        <NavLink
          to={`/${tenant.slug}`}
          className="flex items-baseline gap-3 no-underline min-w-0"
        >
          <span className="font-serif text-xl text-ink dark:text-gray-50 tracking-tight truncate">
            {tenant.name}
          </span>
          <span className="hidden sm:inline text-sm text-ink/60 dark:text-gray-400 truncate">
            {tenant.tagline}
          </span>
        </NavLink>
        <nav className="flex items-center gap-6 text-sm shrink-0 pl-6">
          <NavLink
            to={`/${tenant.slug}/graph`}
            className={({ isActive }) =>
              isActive
                ? "text-accent dark:text-gray-50 font-medium"
                : "text-ink/70 dark:text-gray-400 hover:text-accent dark:hover:text-gray-50"
            }
          >
            Graph
          </NavLink>
          <NavLink
            to="/"
            className="text-ink/50 dark:text-gray-500 hover:text-ink dark:hover:text-gray-200"
          >
            Switch
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
