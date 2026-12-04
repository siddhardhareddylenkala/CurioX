import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/features/workspace/workspace";
import { Route as AppRoute } from "@/routes/app";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({
    meta: [
      { title: "Your Workspace | CurioX" },
      {
        name: "description",
        content:
          "Your CurioX learning workspace. Connect ideas through understanding, visualization, practice, and exploration.",
      },
      { property: "og:title", content: "Your Workspace | CurioX" },
      {
        property: "og:description",
        content:
          "An interconnected workspace for curious minds. Explore the CurioX learning foundation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { session } = AppRoute.useRouteContext();
  return <Workspace session={session} />;
}
