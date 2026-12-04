import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { sanitizeRedirectPath } from "@/lib/auth-redirect";
import { getCurrentSessionFn } from "@/services/session";

export const Route = createFileRoute("/app")({
  beforeLoad: async ({ location }) => {
    const state = await getCurrentSessionFn();

    if (state.status === "unauthenticated") {
      throw redirect({
        to: "/login",
        search: {
          redirect: sanitizeRedirectPath(location.pathname, "/app/dashboard"),
        },
      });
    }

    if (state.status === "unavailable") {
      return {
        session: null,
        authUnavailableReason: state.reason,
      };
    }

    if (
      state.session.schemaReady &&
      !state.session.profile.onboardingCompleted &&
      location.pathname !== "/app/onboarding"
    ) {
      throw redirect({ to: "/app/onboarding" });
    }

    return {
      session: state.session,
      authUnavailableReason: null,
    };
  },
  component: AppLayout,
});

function AppLayout() {
  const { session, authUnavailableReason } = Route.useRouteContext();

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <ErrorState
          message={authUnavailableReason ?? "Authentication is unavailable in this environment."}
        />
        <Button asChild variant="outline">
          <Link to="/">Return to workspace preview</Link>
        </Button>
      </div>
    );
  }

  return (
    <WorkspaceShell session={session}>
      <Outlet />
    </WorkspaceShell>
  );
}
