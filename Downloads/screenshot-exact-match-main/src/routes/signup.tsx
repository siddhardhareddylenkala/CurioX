import { createFileRoute, redirect } from "@tanstack/react-router";
import { SignupForm } from "@/features/auth/signup-form";
import { getCurrentSessionFn } from "@/services/session";

export const Route = createFileRoute("/signup")({
  beforeLoad: async () => {
    const state = await getCurrentSessionFn();
    if (state.status === "authenticated") {
      throw redirect({ to: "/app/dashboard" });
    }
  },
  head: () => ({
    meta: [
      { title: "Create account | CurioX" },
      { name: "description", content: "Create a CurioX account to personalize your workspace." },
    ],
  }),
  component: SignupForm,
});
