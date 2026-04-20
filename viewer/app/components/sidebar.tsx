import { NavLink } from "react-router";
import type { WeekSummary } from "~/lib/content";
import type { Tenant } from "~/lib/tenants";

export function Sidebar({
  tenant,
  weeks,
}: {
  tenant: Tenant;
  weeks: WeekSummary[];
}) {
  return (
    <aside className="w-full md:w-72 md:shrink-0 border-b md:border-b-0 md:border-r border-ink/10 dark:border-gray-800 bg-cream dark:bg-gray-900/50">
      <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto p-6">
        <nav className="space-y-6">
          {weeks.map((week) => (
            <div key={week.slug}>
              <NavLink
                to={`/${tenant.slug}/week/${week.slug}`}
                className={({ isActive }) =>
                  `block font-serif text-base ${
                    isActive
                      ? "text-accent dark:text-gray-50"
                      : "text-ink dark:text-gray-300 hover:text-accent dark:hover:text-gray-50"
                  }`
                }
              >
                {week.title}
              </NavLink>
              <ul className="mt-2 space-y-1">
                {week.days.map((day) => (
                  <li key={day.slug}>
                    <NavLink
                      to={`/${tenant.slug}/day/${day.slug}`}
                      className={({ isActive }) =>
                        `block text-sm pl-3 border-l-2 py-1 ${
                          isActive
                            ? "border-accent text-accent dark:border-gray-100 dark:text-gray-50 font-medium"
                            : "border-ink/15 text-ink/70 hover:text-accent hover:border-accent/50 dark:border-gray-800 dark:text-gray-400 dark:hover:text-gray-50 dark:hover:border-gray-600"
                        }`
                      }
                    >
                      Day {day.number} — {shortLabel(day.title)}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}

function shortLabel(title: string): string {
  const dashSplit = title.split(" — ");
  if (dashSplit.length > 1) return dashSplit[1];
  return title.replace(/^Day\s+\d+\s*/, "");
}
