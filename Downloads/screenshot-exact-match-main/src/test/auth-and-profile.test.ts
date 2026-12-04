import { describe, expect, it } from "vitest";
import { getInitials, sanitizeRedirectPath } from "@/lib/auth-redirect";
import { formatAuthErrorMessage } from "@/services/auth";
import { ProfilePreferencesSchema } from "@/services/profile";

describe("Auth redirect sanitization", () => {
  it("allows internal root and /app paths", () => {
    expect(sanitizeRedirectPath("/")).toBe("/");
    expect(sanitizeRedirectPath("/app/dashboard")).toBe("/app/dashboard");
    expect(sanitizeRedirectPath("/app/profile")).toBe("/app/profile");
    expect(sanitizeRedirectPath(" /app/onboarding ")).toBe("/app/onboarding");
  });

  it("blocks open redirects, protocol-relative URLs, and arbitrary external links", () => {
    expect(sanitizeRedirectPath("https://evil.example/steal")).toBe("/app/dashboard");
    expect(sanitizeRedirectPath("//evil.example/steal")).toBe("/app/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/app/dashboard");
    expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/app/dashboard");
    expect(sanitizeRedirectPath("/login")).toBe("/app/dashboard");
    expect(sanitizeRedirectPath(undefined)).toBe("/app/dashboard");
  });
});

describe("Avatar initials helper", () => {
  it("derives clean initials from display name or email", () => {
    expect(getInitials("Aarav Sharma", "aarav@example.com")).toBe("AS");
    expect(getInitials("Maya", "maya@example.com")).toBe("M");
    expect(getInitials("", "curious@example.com")).toBe("CU");
    expect(getInitials("", "")).toBe("CX");
  });
});

describe("Profile preferences validation", () => {
  it("accepts complete valid student onboarding data", () => {
    const result = ProfilePreferencesSchema.safeParse({
      fullName: "Aarav Sharma",
      displayName: "Aarav",
      themePreference: "dark",
      educationLevel: "high_school",
      gradeOrYear: "Grade 11",
      boardOrCurriculum: "CBSE",
      primarySubjects: ["Mathematics", "Physics"],
      learningGoals: ["Build deep conceptual understanding"],
      dailyGoalMinutes: 45,
      markOnboardingComplete: true,
    });

    expect(result.success).toBe(true);
  });

  it("rejects empty subjects or out-of-range daily study goals", () => {
    const emptySubjects = ProfilePreferencesSchema.safeParse({
      fullName: "Aarav Sharma",
      displayName: "Aarav",
      themePreference: "light",
      educationLevel: "high_school",
      gradeOrYear: "Grade 11",
      boardOrCurriculum: "",
      primarySubjects: [],
      learningGoals: [],
      dailyGoalMinutes: 30,
    });
    expect(emptySubjects.success).toBe(false);

    const invalidMinutes = ProfilePreferencesSchema.safeParse({
      fullName: "Aarav Sharma",
      displayName: "Aarav",
      themePreference: "dark",
      educationLevel: "undergraduate",
      gradeOrYear: "Year 1",
      boardOrCurriculum: "",
      primarySubjects: ["Computer Science"],
      learningGoals: [],
      dailyGoalMinutes: 1000,
    });
    expect(invalidMinutes.success).toBe(false);
  });
});

describe("Auth error formatting", () => {
  it("maps Supabase auth messages to friendly student-facing errors", () => {
    expect(formatAuthErrorMessage("Invalid login credentials", "Fallback")).toContain(
      "Incorrect email or password",
    );
    expect(formatAuthErrorMessage("Email not confirmed", "Fallback")).toContain(
      "verify your email",
    );
    expect(formatAuthErrorMessage("User already registered", "Fallback")).toContain(
      "already exists",
    );
    expect(formatAuthErrorMessage(undefined, "Fallback")).toBe("Fallback");
  });
});
