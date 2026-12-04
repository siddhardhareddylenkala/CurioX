import { createFileRoute, redirect } from "@tanstack/react-router";
import { LoginForm } from "@/features/auth/login-form";
import { sanitizeRedirectPath } from "@/lib/auth-redirect";
import { getCurrentSessionFn } from "@/services/session";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string; error?: string } => ({
    ...(typeof search["redirect"] === "string" ? { redirect: search["redirect"] } : {}),
    ...(typeof search["error"] === "string" ? { error: search["error"] } : {}),
  }),
  beforeLoad: async ({ search }) => {
    const state = await getCurrentSessionFn();
    if (state.status === "authenticated") {
      throw redirect({
        to: sanitizeRedirectPath(search.redirect, "/app/dashboard"),
      });
    }
  },
  head: () => ({
    meta: [
      { title: "Sign in | CurioX" },
      { name: "description", content: "Sign in to your CurioX learning workspace." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect: redirectTo, error } = Route.useSearch();
  return (
    <LoginForm
      {...(redirectTo !== undefined ? { redirectTo } : {})}
      {...(error !== undefined ? { callbackError: error } : {})}
    />
  );
}
