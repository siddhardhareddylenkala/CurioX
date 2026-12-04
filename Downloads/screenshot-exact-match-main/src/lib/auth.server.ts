import "@tanstack/react-start/server-only";
import { createMiddleware } from "@tanstack/react-start";
import type { User } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env.server";
import { createSupabaseSsrClient } from "@/lib/supabase.server";
import type {
  AcademicProfile,
  AppRole,
  AuthSession,
  SessionState,
  UserProfile,
} from "@/types/auth";

type ProfileRow = {
  id: string;
  email: string | null;
  full_name: string;
  display_name: string;
  avatar_url: string | null;
  theme_preference: "dark" | "light";
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
};

type AcademicProfileRow = {
  user_id: string;
  education_level: string;
  grade_or_year: string;
  board_or_curriculum: string;
  primary_subjects: string[];
  learning_goals: string[];
  daily_goal_minutes: number;
  created_at: string;
  updated_at: string;
};

type UserRoleRow = {
  role: AppRole;
};

function isMissingRelationError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (error.message?.includes("does not exist") ?? false) ||
    (error.message?.includes("schema cache") ?? false)
  );
}

function buildFallbackProfile(user: User): UserProfile {
  const metadata = user.user_metadata as Record<string, unknown> | undefined;
  const fullName =
    typeof metadata?.["full_name"] === "string" && metadata["full_name"].trim().length > 0
      ? metadata["full_name"].trim()
      : (user.email?.split("@")[0] ?? "Explorer");
  const now = new Date().toISOString();

  return {
    id: user.id,
    email: user.email ?? null,
    fullName,
    displayName: fullName,
    avatarUrl: null,
    themePreference: "dark",
    onboardingCompleted: false,
    createdAt: user.created_at ?? now,
    updatedAt: now,
  };
}

function buildEmptyAcademicProfile(userId: string): AcademicProfile {
  const now = new Date().toISOString();
  return {
    userId,
    educationLevel: "",
    gradeOrYear: "",
    boardOrCurriculum: "",
    primarySubjects: [],
    learningGoals: [],
    dailyGoalMinutes: 30,
    createdAt: now,
    updatedAt: now,
  };
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    themePreference: row.theme_preference === "light" ? "light" : "dark",
    onboardingCompleted: row.onboarding_completed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAcademicRow(row: AcademicProfileRow): AcademicProfile {
  return {
    userId: row.user_id,
    educationLevel: row.education_level,
    gradeOrYear: row.grade_or_year,
    boardOrCurriculum: row.board_or_curriculum,
    primarySubjects: Array.isArray(row.primary_subjects) ? row.primary_subjects : [],
    learningGoals: Array.isArray(row.learning_goals) ? row.learning_goals : [],
    dailyGoalMinutes: row.daily_goal_minutes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Resolves the verified Supabase Auth user and loads their profile, academic profile,
 * and assigned roles using the request's SSR cookies.
 */
export async function getSessionStateServer(): Promise<SessionState> {
  const envStatus = getServerEnv();
  if (envStatus.status === "unconfigured" || envStatus.status === "partial") {
    return {
      status: "unavailable",
      reason: "Supabase authentication environment variables are not configured.",
    };
  }
  if (envStatus.status === "invalid") {
    return {
      status: "unavailable",
      reason: "Supabase environment configuration is invalid.",
    };
  }

  const supabase = createSupabaseSsrClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: "unauthenticated" };
  }

  const [profileRes, academicRes, rolesRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<ProfileRow>(),
    supabase
      .from("academic_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle<AcademicProfileRow>(),
    supabase.from("user_roles").select("role").eq("user_id", user.id).returns<UserRoleRow[]>(),
  ]);

  const schemaMissing =
    isMissingRelationError(profileRes.error) ||
    isMissingRelationError(academicRes.error) ||
    isMissingRelationError(rolesRes.error);

  if (schemaMissing) {
    const fallbackSession: AuthSession = {
      user: { id: user.id, email: user.email ?? null },
      profile: buildFallbackProfile(user),
      academicProfile: buildEmptyAcademicProfile(user.id),
      roles: ["student"],
      schemaReady: false,
    };
    return { status: "authenticated", session: fallbackSession };
  }

  let profile = profileRes.data ? mapProfileRow(profileRes.data) : null;
  if (!profile) {
    // Provision profile if user signed up before the SQL trigger was installed.
    const fallback = buildFallbackProfile(user);
    const { data: inserted } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email ?? null,
          full_name: fallback.fullName,
          display_name: fallback.displayName,
        },
        { onConflict: "id" },
      )
      .select("*")
      .maybeSingle<ProfileRow>();
    profile = inserted ? mapProfileRow(inserted) : fallback;
  }

  const academicProfile = academicRes.data
    ? mapAcademicRow(academicRes.data)
    : buildEmptyAcademicProfile(user.id);

  const roles: AppRole[] =
    rolesRes.data && rolesRes.data.length > 0 ? rolesRes.data.map((r) => r.role) : ["student"];

  return {
    status: "authenticated",
    session: {
      user: { id: user.id, email: user.email ?? null },
      profile,
      academicProfile,
      roles,
      schemaReady: true,
    },
  };
}

/**
 * Function middleware for protected `createServerFn` handlers.
 * Derives identity strictly from Supabase Auth (`getUser()`), never client payloads.
 */
export const requireAuthMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const envStatus = getServerEnv();
    if (envStatus.status !== "configured") {
      throw new Error("Authentication service is not configured.");
    }

    const supabase = createSupabaseSsrClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      throw new Error("Unauthorized: please sign in to continue.");
    }

    return next({
      context: {
        supabase,
        user: {
          id: user.id,
          email: user.email ?? null,
        },
      },
    });
  },
);
