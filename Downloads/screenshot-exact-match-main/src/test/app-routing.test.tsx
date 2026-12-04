import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("matches the workspace dashboard under the shared app layout", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/app/dashboard");
    expect(matches.map((match) => match.routeId)).toContain("/app");
    expect(matches.at(-1)?.routeId).toBe("/app/dashboard");
  });
  it("matches authentication and protected profile routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/login").at(-1)?.routeId).toBe("/login");
    expect(router.matchRoutes("/signup").at(-1)?.routeId).toBe("/signup");
    expect(router.matchRoutes("/reset-password").at(-1)?.routeId).toBe("/reset-password");
    expect(router.matchRoutes("/auth/callback").at(-1)?.routeId).toBe("/auth/callback");
    expect(router.matchRoutes("/app/onboarding").map((m) => m.routeId)).toContain("/app");
    expect(router.matchRoutes("/app/profile").map((m) => m.routeId)).toContain("/app");
  });
});
