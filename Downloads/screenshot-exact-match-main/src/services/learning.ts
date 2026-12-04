import type { LearningService } from "@/types/learning";

// Explicitly unavailable, not a fake backend. Replace this adapter after integration.
export const learningService: LearningService = {
  async listSessions() {
    return {
      status: "unavailable",
      reason: "Learning accounts and saved sessions are not connected yet.",
    };
  },
};
