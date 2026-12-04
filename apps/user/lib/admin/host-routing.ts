/**
 * Utilitas routing berbasis host untuk memisahkan pintu masuk subdomain admin
 * (mis. admin.example.test) dari host utama (mis. sirkula-gamma.vercel.app)
 * tanpa melemahkan guard server di rute mana pun.
 */

export function normalizeHostname(rawHost: string | null | undefined): string {
  if (!rawHost || typeof rawHost !== "string") return "";
  const firstSegment = rawHost.split(",")[0]?.trim().toLowerCase() ?? "";
  if (!firstSegment) return "";
  // Buang port jika ada (mis. admin.localhost:3000 -> admin.localhost)
  return firstSegment.replace(/:\d+$/, "");
}

export function isAdminSubdomainHost(
  rawHost: string | null | undefined,
  configuredAdminHost?: string | null
): boolean {
  const host = normalizeHostname(rawHost);
  if (!host) return false;

  const customAdmin = normalizeHostname(configuredAdminHost);
  if (customAdmin && host === customAdmin) {
    return true;
  }

  return host.startsWith("admin.") && host.length > "admin.".length;
}
