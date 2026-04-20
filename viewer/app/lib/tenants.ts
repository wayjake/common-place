export type Tenant = {
  slug: string;
  name: string;
  tagline: string;
};

export const tenants: Tenant[] = [
  {
    slug: "becca",
    name: "Becca's personal brand",
    tagline: "the how behind the how",
  },
  {
    slug: "jake",
    name: "Build with Jake",
    tagline: "the product builder's shape map",
  },
];

export function listTenants(): Tenant[] {
  return tenants;
}

export function getTenant(slug: string): Tenant | null {
  return tenants.find((t) => t.slug === slug) ?? null;
}

export function isTenantSlug(slug: string): boolean {
  return tenants.some((t) => t.slug === slug);
}
