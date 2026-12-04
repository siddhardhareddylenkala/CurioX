import { createServerFn } from "@tanstack/react-start";
import type { SessionState } from "@/types/auth";

/**
 * Server function resolving the verified Supabase session, profile, academic profile, and roles.
 */
export const getCurrentSessionFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<SessionState> => {
    const { getSessionStateServer } = await import("@/lib/auth.server");
    return getSessionStateServer();
  },
);

/**
 * Clears Supabase SSR auth cookies on the server during sign-out.
 */
export const signOutServerFn = createServerFn({ method: "POST" }).handler(async () => {
  const { getServerEnv } = await import("@/lib/env.server");
  const { createSupabaseSsrClient } = await import("@/lib/supabase.server");

  if (getServerEnv().status !== "configured") {
    return { ok: true };
  }

  const supabase = createSupabaseSsrClient();
  await supabase.auth.signOut();
  return { ok: true };
});
