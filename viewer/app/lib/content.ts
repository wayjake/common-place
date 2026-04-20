const readmeModules = import.meta.glob("../../../content/*/README.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const weekModules = import.meta.glob("../../../content/*/week-*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const dayModules = import.meta.glob("../../../content/*/days/day-*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function firstHeading(markdown: string): string {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : "";
}

export function stripFirstHeading(markdown: string): string {
  return markdown.replace(/^#\s+.+\n+/, "");
}

function slugFromPath(path: string): string {
  const file = path.split("/").pop() ?? "";
  return file.replace(/\.md$/, "");
}

function tenantFromPath(path: string): string {
  const match = path.match(/\/content\/([^/]+)\//);
  return match ? match[1] : "";
}

export type DaySummary = {
  slug: string;
  number: number;
  title: string;
  weekSlug: string;
};

export type WeekSummary = {
  slug: string;
  number: number;
  title: string;
  days: DaySummary[];
};

function weekForDayNumber(n: number): string {
  if (n <= 7) return "week-1";
  if (n <= 14) return "week-2";
  if (n <= 21) return "week-3";
  return "week-4";
}

export function getReadme(
  tenant: string,
): { title: string; body: string } | null {
  const entry = Object.entries(readmeModules).find(
    ([path]) => tenantFromPath(path) === tenant,
  );
  if (!entry) return null;
  const body = entry[1];
  return { title: firstHeading(body) || "Content plan", body };
}

export function listDays(tenant: string): DaySummary[] {
  return Object.entries(dayModules)
    .filter(([path]) => tenantFromPath(path) === tenant)
    .map(([path, body]) => {
      const slug = slugFromPath(path);
      const number = Number(slug.replace("day-", ""));
      return {
        slug,
        number,
        title: firstHeading(body) || slug,
        weekSlug: weekForDayNumber(number),
      };
    })
    .sort((a, b) => a.number - b.number);
}

export function listWeeks(tenant: string): WeekSummary[] {
  const days = listDays(tenant);
  return Object.entries(weekModules)
    .filter(([path]) => tenantFromPath(path) === tenant)
    .map(([path, body]) => {
      const slug = slugFromPath(path);
      const number = Number(slug.replace("week-", ""));
      return {
        slug,
        number,
        title: firstHeading(body) || slug,
        days: days.filter((d) => d.weekSlug === slug),
      };
    })
    .sort((a, b) => a.number - b.number);
}

export function getDay(
  tenant: string,
  slug: string,
): { body: string; meta: DaySummary } | null {
  const entry = Object.entries(dayModules).find(
    ([path]) => tenantFromPath(path) === tenant && slugFromPath(path) === slug,
  );
  if (!entry) return null;
  const [, body] = entry;
  const number = Number(slug.replace("day-", ""));
  return {
    body,
    meta: {
      slug,
      number,
      title: firstHeading(body) || slug,
      weekSlug: weekForDayNumber(number),
    },
  };
}

export function getWeek(
  tenant: string,
  slug: string,
): { body: string; meta: WeekSummary } | null {
  const entry = Object.entries(weekModules).find(
    ([path]) => tenantFromPath(path) === tenant && slugFromPath(path) === slug,
  );
  if (!entry) return null;
  const [, body] = entry;
  const number = Number(slug.replace("week-", ""));
  const days = listDays(tenant).filter((d) => d.weekSlug === slug);
  return {
    body,
    meta: { slug, number, title: firstHeading(body) || slug, days },
  };
}
