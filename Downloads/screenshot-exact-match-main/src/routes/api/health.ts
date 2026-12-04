import { createFileRoute } from "@tanstack/react-router";
import { getServerEnv } from "@/lib/env.server";
import { checkSupabaseHealth } from "@/lib/supabase.server";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        const envStatus = getServerEnv();
        const supabaseStatus = await checkSupabaseHealth();

        const isDegraded =
          envStatus.status === "invalid" || supabaseStatus.status === "unreachable";

        return Response.json(
          {
            ok: !isDegraded,
            service: "curiox",
            phase: 1,
            timestamp: new Date().toISOString(),
            checks: {
              env: {
                status: envStatus.status,
                missingCore: envStatus.missingCore,
                missingOptional: envStatus.missingOptional,
                errors: envStatus.errors,
              },
              supabase: supabaseStatus,
            },
          },
          {
            status: isDegraded ? 503 : 200,
            headers: {
              "cache-control": "no-store",
            },
          },
        );
      },
    },
  },
});
