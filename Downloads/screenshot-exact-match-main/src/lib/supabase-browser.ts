import { createBrowserClient } from "@supabase/ssr";
import { createClientOnlyFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getClientEnv } from "@/lib/env.public";

let cachedBrowserClient: SupabaseClient | null = null;

/**
 * Returns a cookie-synced browser Supabase client using only public `VITE_*` variables,
 * or `null` when Supabase is not yet configured or when invoked during SSR.
 */
export const getSupabaseBrowserClient = createClientOnlyFn((): SupabaseClient | null => {
  if (cachedBrowserClient) return cachedBrowserClient;

  const { configured, valid, env } = getClientEnv();
  if (!configured || !valid || !env.supabaseUrl || !env.supabaseAnonKey) {
    return null;
  }

  cachedBrowserClient = createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
  return cachedBrowserClient;
});
