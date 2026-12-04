/**
 * Restricts post-auth redirect targets to safe internal paths (prevents open redirects).
 */
export function sanitizeRedirectPath(rawPath: unknown, fallback = "/app/dashboard"): string {
  if (typeof rawPath !== "string") return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (trimmed.includes("://")) return fallback;

  // Allow root or /app subpaths only.
  if (trimmed === "/" || trimmed === "/app" || trimmed.startsWith("/app/")) {
    return trimmed;
  }

  return fallback;
}

export function getInitials(name?: string | null, email?: string | null): string {
  const source = (name ?? "").trim();
  if (source.length > 0) {
    const parts = source.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? "";
    const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
    const combined = `${first}${second}`.toUpperCase();
    if (combined.length > 0) return combined;
  }

  const emailPrefix = (email ?? "").split("@")[0]?.trim() ?? "";
  if (emailPrefix.length >= 2) {
    return emailPrefix.slice(0, 2).toUpperCase();
  }
  if (emailPrefix.length === 1) {
    return emailPrefix.toUpperCase();
  }

  return "CX";
}
