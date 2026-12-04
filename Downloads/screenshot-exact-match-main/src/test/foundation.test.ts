import { describe, expect, it } from "vitest";
import { learningService } from "@/services/learning";
import { demoSessions } from "@/data/demo";
import { searchModules } from "@/config/modules";

describe("Phase 0 integration honesty", () => {
  it("does not fabricate saved learning when the backend is disconnected", async () => {
    const result = await learningService.listSessions();
    expect(result.status).toBe("unavailable");
    expect("data" in result).toBe(false);
  });
  it("does not fabricate student session data", () => {
    expect(demoSessions).toHaveLength(0);
  });
});

describe("Workspace module search", () => {
  it("finds video learning case-insensitively", () => {
    expect(searchModules(" VIDEO ").map((module) => module.id)).toEqual(["video"]);
  });
  it("returns no module for an unknown query", () => {
    expect(searchModules("no-such-module")).toEqual([]);
  });
});
