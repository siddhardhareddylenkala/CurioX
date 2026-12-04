import { createFileRoute } from "@tanstack/react-router";
import { ProfileForm } from "@/features/profile/profile-form";
import { Route as AppRoute } from "@/routes/app";

export const Route = createFileRoute("/app/onboarding")({
  head: () => ({
    meta: [
      { title: "Academic Onboarding | CurioX" },
      { name: "description", content: "Set up your CurioX explorer and academic preferences." },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const { session } = AppRoute.useRouteContext();
  if (!session) return null;
  return <ProfileForm session={session} mode="onboarding" />;
}
