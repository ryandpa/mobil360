export const RESERVED_TENANT_SLUGS = [
  "www",
  "app",
  "admin",
  "api",
  "dashboard",
  "login",
  "static",
  "cdn",
  "assets",
  "images"
] as const;

const reservedSet = new Set<string>(RESERVED_TENANT_SLUGS);

export function normalizeTenantSlug(input: string) {
  return input.trim().toLowerCase();
}

export function isReservedTenantSlug(input: string) {
  return reservedSet.has(normalizeTenantSlug(input));
}

export function isValidTenantSlug(input: string) {
  const v = normalizeTenantSlug(input);
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
}

