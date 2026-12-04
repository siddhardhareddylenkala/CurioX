import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "@/lib/auth-middleware";
import { EDUCATION_LEVELS, type AuthSession } from "@/types/auth";
import type { ServiceResult } from "@/types/learning";

export const ProfilePreferencesSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(100),
  displayName: z.string().trim().min(1, "Display name is required").max(60),
  themePreference: z.enum(["dark", "light"]),
  educationLevel: z.enum(EDUCATION_LEVELS),
  gradeOrYear: z.string().trim().min(1, "Grade or academic year is required").max(60),
  boardOrCurriculum: z.string().trim().max(80).default(""),
  primarySubjects: z
    .array(z.string().trim().min(1).max(40))
    .min(1, "Select at least one subject")
    .max(12),
  learningGoals: z.array(z.string().trim().min(1).max(80)).max(8).default([]),
  dailyGoalMinutes: z.number().int().min(5).max(480),
  markOnboardingComplete: z.boolean().optional(),
});

export type ProfilePreferencesInput = z.infer<typeof ProfilePreferencesSchema>;

/**
 * Persists the authenticated user's profile and academic preferences strictly for `context.user.id`.
 */
export const saveProfilePreferencesFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(ProfilePreferencesSchema)
  .handler(async ({ context, data }): Promise<ServiceResult<AuthSession>> => {
    const { getSessionStateServer } = await import("@/lib/auth.server");

    const profilePayload: Record<string, unknown> = {
      id: context.user.id,
      email: context.user.email,
      full_name: data.fullName,
      display_name: data.displayName,
      theme_preference: data.themePreference,
    };
    if (data.markOnboardingComplete) {
      profilePayload["onboarding_completed"] = true;
    }

    const { error: profileError } = await context.supabase
      .from("profiles")
      .upsert(profilePayload, { onConflict: "id" });

    if (profileError) {
      const missingTable =
        profileError.code === "42P01" ||
        profileError.code === "PGRST205" ||
        profileError.message.includes("does not exist") ||
        profileError.message.includes("schema cache");

      if (missingTable) {
        return {
          status: "unavailable",
          reason:
            "Phase 2 database tables are not provisioned yet. Run docs/sql/001_phase2_auth_and_profiles.sql in Supabase SQL Editor.",
        };
      }
      return { status: "error", message: profileError.message };
    }

    const { error: academicError } = await context.supabase.from("academic_profiles").upsert(
      {
        user_id: context.user.id,
        education_level: data.educationLevel,
        grade_or_year: data.gradeOrYear,
        board_or_curriculum: data.boardOrCurriculum,
        primary_subjects: data.primarySubjects,
        learning_goals: data.learningGoals,
        daily_goal_minutes: data.dailyGoalMinutes,
      },
      { onConflict: "user_id" },
    );

    if (academicError) {
      return { status: "error", message: academicError.message };
    }

    const refreshed = await getSessionStateServer();
    if (refreshed.status !== "authenticated") {
      return { status: "error", message: "Saved changes, but could not reload session." };
    }

    return { status: "success", data: refreshed.session };
  });
