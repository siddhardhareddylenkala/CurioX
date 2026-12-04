import "@tanstack/react-start/server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getCookies, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { getServerEnv, requireServerSupabaseEnv } from "@/lib/env.server";

export interface SupabaseHealthStatus {
  status: "reachable" | "unconfigured" | "invalid" | "unreachable";
  reachable: boolean;
  httpStatus?: number;
  latencyMs?: number;
  message: string;
}

/**
 * Creates a per-request SSR Supabase client reading/writing session cookies
 * via TanStack Start server request utilities.
 */
export function createSupabaseSsrClient(): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = requireServerSupabaseEnv();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        const cookieMap = getCookies();
        return Object.entries(cookieMap).map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet, headers) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            setCookie(name, value, options);
          }
          for (const [key, value] of Object.entries(headers)) {
            setResponseHeader(key as Parameters<typeof setResponseHeader>[0], value);
          }
        } catch {
          // Response headers may already be committed during late SSR streaming.
        }
      },
    },
  });
}

/**
 * Creates a stateless server-side Supabase client scoped with the anon key (RLS enforced).
 */
export function createSupabaseServerClient(): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = requireServerSupabaseEnv();
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Creates a privileged server-only Supabase admin client using `SUPABASE_SERVICE_ROLE_KEY`.
 * Returns `null` if the service role key is not configured.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  const { supabaseUrl, supabaseServiceRoleKey } = requireServerSupabaseEnv();
  if (!supabaseServiceRoleKey) return null;

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function isLegacyJwtKey(key: string): boolean {
  return (
    !key.startsWith("sb_publishable_") &&
    !key.startsWith("sb_secret_") &&
    key.split(".").length === 3
  );
}

async function readSafeSupabaseErrorDetail(response: Response): Promise<string | null> {
  try {
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) return null;
    const payload = (await response.json()) as {
      message?: unknown;
      hint?: unknown;
      msg?: unknown;
      error_description?: unknown;
    };
    const parts = [payload.message ?? payload.msg ?? payload.error_description, payload.hint]
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .map((v) => v.trim());
    return parts.length > 0 ? parts.join(" — ") : null;
  } catch {
    return null;
  }
}

/**
 * Checks connectivity to the configured Supabase project's GoTrue health endpoint.
 * Does not require database tables to exist in Phase 1.
 */
export async function checkSupabaseHealth(
  fetchImpl: typeof fetch = fetch,
): Promise<SupabaseHealthStatus> {
  const envResult = getServerEnv();

  if (envResult.status === "invalid") {
    return {
      status: "invalid",
      reachable: false,
      message:
        envResult.errors.length > 0
          ? `Server environment variables failed validation: ${envResult.errors.join("; ")}`
          : "Server environment variables failed validation.",
    };
  }

  if (!envResult.config.supabaseUrl || !envResult.config.supabaseAnonKey) {
    return {
      status: "unconfigured",
      reachable: false,
      message: "Supabase URL or anon key is not configured yet.",
    };
  }

  const anonKey = envResult.config.supabaseAnonKey;
  const healthUrl = new URL("/auth/v1/health", envResult.config.supabaseUrl).toString();
  const headers: Record<string, string> = {
    apikey: anonKey,
    ...(isLegacyJwtKey(anonKey) ? { Authorization: `Bearer ${anonKey}` } : {}),
  };
  const startedAt = Date.now();

  try {
    const response = await fetchImpl(healthUrl, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(3000),
    });

    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      const detail = await readSafeSupabaseErrorDetail(response);
      return {
        status: "unreachable",
        reachable: false,
        httpStatus: response.status,
        latencyMs,
        message: detail
          ? `Supabase health endpoint responded with HTTP ${response.status}: ${detail}`
          : `Supabase health endpoint responded with HTTP ${response.status}.`,
      };
    }

    return {
      status: "reachable",
      reachable: true,
      httpStatus: response.status,
      latencyMs,
      message: "Supabase project is reachable.",
    };
  } catch {
    return {
      status: "unreachable",
      reachable: false,
      latencyMs: Date.now() - startedAt,
      message: "Failed to reach Supabase health endpoint within timeout.",
    };
  }
}
