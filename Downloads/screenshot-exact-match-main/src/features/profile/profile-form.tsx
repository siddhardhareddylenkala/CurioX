import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  LoaderCircle,
  LogOut,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService } from "@/services/auth";
import { ProfilePreferencesSchema, saveProfilePreferencesFn } from "@/services/profile";
import {
  EDUCATION_LEVELS,
  type AuthSession,
  type EducationLevel,
  type ThemePreference,
} from "@/types/auth";

const EDUCATION_LABELS: Record<EducationLevel, string> = {
  middle_school: "Middle School",
  high_school: "High School",
  undergraduate: "Undergraduate",
  graduate: "Graduate",
  competitive_prep: "Competitive Exams",
  self_learner: "Independent Learner",
};

const SUGGESTED_SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Economics",
  "History",
  "Literature",
];

const SUGGESTED_GOALS = [
  "Build deep conceptual understanding",
  "Prepare for upcoming exams",
  "Sharpen problem-solving speed",
  "Bridge prerequisite knowledge gaps",
  "Explore hands-on visual labs",
];

export function ProfileForm({
  session,
  mode,
}: {
  session: AuthSession;
  mode: "onboarding" | "profile";
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const savePreferences = useServerFn(saveProfilePreferencesFn);

  const initialLevel = EDUCATION_LEVELS.includes(
    session.academicProfile.educationLevel as EducationLevel,
  )
    ? (session.academicProfile.educationLevel as EducationLevel)
    : "high_school";

  const [fullName, setFullName] = useState(session.profile.fullName);
  const [displayName, setDisplayName] = useState(session.profile.displayName);
  const [themePreference, setThemePreference] = useState<ThemePreference>(
    session.profile.themePreference,
  );
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(initialLevel);
  const [gradeOrYear, setGradeOrYear] = useState(session.academicProfile.gradeOrYear);
  const [boardOrCurriculum, setBoardOrCurriculum] = useState(
    session.academicProfile.boardOrCurriculum,
  );
  const [primarySubjects, setPrimarySubjects] = useState<string[]>(
    session.academicProfile.primarySubjects,
  );
  const [customSubject, setCustomSubject] = useState("");
  const [learningGoals, setLearningGoals] = useState<string[]>(
    session.academicProfile.learningGoals,
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(
    session.academicProfile.dailyGoalMinutes,
  );
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function toggleSubject(subject: string) {
    setPrimarySubjects((current) =>
      current.includes(subject)
        ? current.filter((item) => item !== subject)
        : current.length < 12
          ? [...current, subject]
          : current,
    );
  }

  function addCustomSubject() {
    const trimmed = customSubject.trim();
    if (!trimmed) return;
    if (!primarySubjects.includes(trimmed) && primarySubjects.length < 12) {
      setPrimarySubjects((current) => [...current, trimmed]);
    }
    setCustomSubject("");
  }

  function toggleGoal(goal: string) {
    setLearningGoals((current) =>
      current.includes(goal)
        ? current.filter((item) => item !== goal)
        : current.length < 8
          ? [...current, goal]
          : current,
    );
  }

  function handleThemeSelect(theme: ThemePreference) {
    setThemePreference(theme);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("light", theme === "light");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = ProfilePreferencesSchema.safeParse({
      fullName,
      displayName,
      themePreference,
      educationLevel,
      gradeOrYear,
      boardOrCurriculum,
      primarySubjects,
      learningGoals,
      dailyGoalMinutes: Number(dailyGoalMinutes),
      markOnboardingComplete: mode === "onboarding" ? true : session.profile.onboardingCompleted,
    });

    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Please review your profile details.");
      return;
    }

    setSaving(true);
    try {
      const result = await savePreferences({ data: parsed.data });
      if (result.status === "unavailable") {
        setErrorMessage(result.reason);
        return;
      }
      if (result.status === "error") {
        setErrorMessage(result.message);
        return;
      }

      toast.success(
        mode === "onboarding"
          ? "Academic profile ready! Welcome to CurioX."
          : "Profile preferences updated.",
      );
      await router.invalidate();
      if (mode === "onboarding") {
        await navigate({ to: "/app/dashboard" });
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await authService.signOut();
    queryClient.clear();
    await router.invalidate();
    await navigate({ to: "/login" });
  }

  return (
    <main id="main-content" className="workspace-content profile-page">
      <div className="page-heading">
        <div className="breadcrumb">
          <GraduationCap size={14} />
          Workspace
          <span>·</span>
          <span>{mode === "onboarding" ? "Academic onboarding" : "Profile & preferences"}</span>
        </div>
        {mode === "profile" && (
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut size={14} />
            <span>Sign out</span>
          </Button>
        )}
      </div>

      <section className="profile-header">
        <div>
          <h1>
            {mode === "onboarding"
              ? "Personalize your learning space"
              : "Your explorer & academic profile"}
          </h1>
          <p>
            {mode === "onboarding"
              ? "Tell CurioX what you are studying so future courses, practice, and AI guidance fit your level."
              : "Manage your identity, academic context, daily goal, and workspace theme."}
          </p>
        </div>
        <div className="profile-role-badges">
          {session.roles.map((role) => (
            <Badge key={role} variant="secondary" className="capitalize">
              <ShieldCheck size={12} className="mr-1" />
              {role}
            </Badge>
          ))}
        </div>
      </section>

      {!session.schemaReady && (
        <div role="alert" className="auth-alert auth-alert-warning mb-6">
          <AlertTriangle size={18} />
          <div>
            <strong>Database tables pending setup</strong>
            <p>
              Run <code>docs/sql/001_phase2_auth_and_profiles.sql</code> in your Supabase Dashboard
              SQL Editor before saving profile changes.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="auth-alert auth-alert-error mb-6">
          <AlertTriangle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      <form className="profile-form-grid" onSubmit={handleSubmit} noValidate>
        <section className="profile-panel">
          <h2>Identity & appearance</h2>
          <div className="profile-fields">
            <div className="auth-field">
              <Label htmlFor="profile-email">Account email</Label>
              <Input id="profile-email" value={session.user.email ?? ""} disabled />
            </div>

            <div className="auth-field">
              <Label htmlFor="profile-fullname">Full name</Label>
              <Input
                id="profile-fullname"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your full name"
                required
              />
            </div>

            <div className="auth-field">
              <Label htmlFor="profile-displayname">Display name</Label>
              <Input
                id="profile-displayname"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Name shown in your workspace"
                required
              />
            </div>

            <div className="auth-field">
              <Label>Workspace appearance</Label>
              <div className="theme-toggle-row">
                <Button
                  type="button"
                  variant={themePreference === "dark" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleThemeSelect("dark")}
                >
                  <Moon size={14} />
                  <span>Dark</span>
                </Button>
                <Button
                  type="button"
                  variant={themePreference === "light" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleThemeSelect("light")}
                >
                  <Sun size={14} />
                  <span>Light</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="profile-panel">
          <h2>Academic context</h2>
          <div className="profile-fields">
            <div className="auth-field">
              <Label>Education stage</Label>
              <div className="chip-grid">
                {EDUCATION_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`choice-chip ${educationLevel === level ? "choice-chip-active" : ""}`}
                    onClick={() => setEducationLevel(level)}
                  >
                    {EDUCATION_LABELS[level]}
                  </button>
                ))}
              </div>
            </div>

            <div className="profile-two-col">
              <div className="auth-field">
                <Label htmlFor="profile-grade">Grade or academic year</Label>
                <Input
                  id="profile-grade"
                  value={gradeOrYear}
                  onChange={(event) => setGradeOrYear(event.target.value)}
                  placeholder="e.g. Grade 11, 2nd Year B.Tech"
                  required
                />
              </div>

              <div className="auth-field">
                <Label htmlFor="profile-board">Board / curriculum (optional)</Label>
                <Input
                  id="profile-board"
                  value={boardOrCurriculum}
                  onChange={(event) => setBoardOrCurriculum(event.target.value)}
                  placeholder="e.g. CBSE, IB, AP, Self-paced"
                />
              </div>
            </div>

            <div className="auth-field">
              <Label>Daily study goal (minutes)</Label>
              <div className="chip-grid">
                {[15, 30, 45, 60, 90].map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    className={`choice-chip ${dailyGoalMinutes === minutes ? "choice-chip-active" : ""}`}
                    onClick={() => setDailyGoalMinutes(minutes)}
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="profile-panel profile-panel-wide">
          <h2>Subjects & learning goals</h2>
          <div className="profile-fields">
            <div className="auth-field">
              <Label>Primary subjects (pick at least 1)</Label>
              <div className="chip-grid">
                {Array.from(new Set([...SUGGESTED_SUBJECTS, ...primarySubjects])).map((subject) => (
                  <button
                    key={subject}
                    type="button"
                    className={`choice-chip ${primarySubjects.includes(subject) ? "choice-chip-active" : ""}`}
                    onClick={() => toggleSubject(subject)}
                  >
                    {subject}
                  </button>
                ))}
              </div>
              <div className="custom-chip-row">
                <Input
                  aria-label="Add custom subject"
                  placeholder="Add another subject..."
                  value={customSubject}
                  onChange={(event) => setCustomSubject(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addCustomSubject();
                    }
                  }}
                />
                <Button type="button" variant="outline" size="sm" onClick={addCustomSubject}>
                  <Plus size={14} />
                  <span>Add</span>
                </Button>
              </div>
            </div>

            <div className="auth-field">
              <Label>What brings you to CurioX?</Label>
              <div className="chip-grid">
                {SUGGESTED_GOALS.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    className={`choice-chip ${learningGoals.includes(goal) ? "choice-chip-active" : ""}`}
                    onClick={() => toggleGoal(goal)}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="profile-actions">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <LoaderCircle className="loading-spinner" size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}
            <span>
              {saving
                ? "Saving..."
                : mode === "onboarding"
                  ? "Complete setup & enter workspace"
                  : "Save preferences"}
            </span>
          </Button>
        </div>
      </form>
    </main>
  );
}
