import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { Workspace } from "@/features/workspace/workspace";
import { getCurrentSessionFn } from "@/services/session";

export const Route = createFileRoute("/")({
  loader: async () => {
    const state = await getCurrentSessionFn();
    return {
      session: state.status === "authenticated" ? state.session : null,
    };
  },
  head: () => ({
    meta: [
      { title: "CurioX | A Space for Your Curiosity" },
      {
        name: "description",
        content:
          "Explore CurioX, an interconnected educational workspace built around understanding, visualization, practice, application, and improvement.",
      },
      { property: "og:title", content: "CurioX | A Space for Your Curiosity" },
      {
        property: "og:description",
        content:
          "A learning foundation for curious minds. Understand. Visualize. Practise. Apply. Improve.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { session } = Route.useLoaderData();
  return (
    <WorkspaceShell session={session}>
      <Workspace session={session} />
    </WorkspaceShell>
  );
}
