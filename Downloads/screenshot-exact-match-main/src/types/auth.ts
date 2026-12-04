export type AppRole = "student" | "teacher" | "moderator" | "admin";

export type ThemePreference = "dark" | "light";

export const EDUCATION_LEVELS = [
  "middle_school",
  "high_school",
  "undergraduate",
  "graduate",
  "competitive_prep",
  "self_learner",
] as const;

export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string;
  displayName: string;
  avatarUrl: string | null;
  themePreference: ThemePreference;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicProfile {
  userId: string;
  educationLevel: string;
  gradeOrYear: string;
  boardOrCurriculum: string;
  primarySubjects: string[];
  learningGoals: string[];
  dailyGoalMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: {
    id: string;
    email: string | null;
  };
  profile: UserProfile;
  academicProfile: AcademicProfile;
  roles: AppRole[];
  schemaReady: boolean;
}

export type SessionState =
  | { status: "authenticated"; session: AuthSession }
  | { status: "unauthenticated" }
  | { status: "unavailable"; reason: string };
