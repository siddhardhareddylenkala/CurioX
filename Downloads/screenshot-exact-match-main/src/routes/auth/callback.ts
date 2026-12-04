import { createFileRoute } from "@tanstack/react-router";
import { sanitizeRedirectPath } from "@/lib/auth-redirect";
import { getServerEnv } from "@/lib/env.server";
import { createSupabaseSsrClient } from "@/lib/supabase.server";

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const requestUrl = new URL(request.url);
        const code = requestUrl.searchParams.get("code");
        const nextPath = sanitizeRedirectPath(
          requestUrl.searchParams.get("next"),
          "/app/dashboard",
        );

        const envStatus = getServerEnv();
        if (envStatus.status !== "configured") {
          return Response.redirect(new URL("/login?error=unconfigured", requestUrl.origin), 302);
        }

        if (code) {
          const supabase = createSupabaseSsrClient();
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            return Response.redirect(
              new URL("/login?error=auth_callback_failed", requestUrl.origin),
              302,
            );
          }
        }

        return Response.redirect(new URL(nextPath, requestUrl.origin), 302);
      },
    },
  },
});
