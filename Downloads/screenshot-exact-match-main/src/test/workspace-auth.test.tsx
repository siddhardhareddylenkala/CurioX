import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Workspace } from "@/features/workspace/workspace";
import type { AuthSession } from "@/types/auth";

const sampleSession: AuthSession = {
  user: {
    id: "user-123",
    email: "student@curiox.edu",
  },
  profile: {
    id: "user-123",
    email: "student@curiox.edu",
    fullName: "Aarav Sharma",
    displayName: "Aarav",
    avatarUrl: null,
    themePreference: "dark",
    onboardingCompleted: true,
    createdAt: "2026-11-30T00:00:00.000Z",
    updatedAt: "2026-11-30T00:00:00.000Z",
  },
  academicProfile: {
    userId: "user-123",
    educationLevel: "high_school",
    gradeOrYear: "Grade 11",
    boardOrCurriculum: "CBSE",
    primarySubjects: ["Physics"],
    learningGoals: [],
    dailyGoalMinutes: 30,
    createdAt: "2026-11-30T00:00:00.000Z",
    updatedAt: "2026-11-30T00:00:00.000Z",
  },
  roles: ["student"],
  schemaReady: true,
};

describe("Workspace session display", () => {
  it("shows Foundation preview when no user is signed in", () => {
    render(<Workspace session={null} />);
    expect(screen.getByText("Foundation preview")).toBeInTheDocument();
    expect(screen.getByText("NO ACCOUNT CONNECTED")).toBeInTheDocument();
  });

  it("displays authenticated user name and email when signed in", () => {
    render(<Workspace session={sampleSession} />);
    expect(screen.getByText("Aarav · student@curiox.edu")).toBeInTheDocument();
    expect(screen.getByText("student@curiox.edu")).toBeInTheDocument();
  });
});
