import { createFileRoute } from "@tanstack/react-router";
import { ProfileForm } from "@/features/profile/profile-form";
import { Route as AppRoute } from "@/routes/app";

export const Route = createFileRoute("/app/profile")({
  head: () => ({
    meta: [
      { title: "Profile & Preferences | CurioX" },
      { name: "description", content: "Manage your CurioX profile, academic stage, and theme." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { session } = AppRoute.useRouteContext();
  if (!session) return null;
  return <ProfileForm session={session} mode="profile" />;
}
