import { createMiddleware } from "@tanstack/react-start";

/**
 * Function middleware for protected `createServerFn` handlers.
 * Dynamically imports server-only auth helpers inside `.server(...)` so client bundles
 * never pull `@tanstack/react-start/server-only` modules.
 */
export const authMiddleware = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { getServerEnv } = await import("@/lib/env.server");
  const { createSupabaseSsrClient } = await import("@/lib/supabase.server");

  const envStatus = getServerEnv();
  if (envStatus.status !== "configured") {
    throw new Error("Authentication service is not configured.");
  }

  const supabase = createSupabaseSsrClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Unauthorized: please sign in to continue.");
  }

  return next({
    context: {
      supabase,
      user: {
        id: user.id,
        email: user.email ?? null,
      },
    },
  });
});
