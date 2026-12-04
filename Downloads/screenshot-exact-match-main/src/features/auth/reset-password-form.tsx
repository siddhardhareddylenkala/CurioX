import { Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, KeyRound, LoaderCircle, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { authService } from "@/services/auth";
import { AuthShell } from "./auth-shell";

const RequestResetSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

const UpdatePasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters.").max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function ResetPasswordForm() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"request" | "update">("request");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("update");
      }
    });

    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      setMode("update");
    }

    return () => subscription.unsubscribe();
  }, []);

  async function handleRequestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = RequestResetSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Enter a valid email.");
      return;
    }

    setSubmitting(true);
    const result = await authService.requestPasswordReset(parsed.data.email);
    setSubmitting(false);

    if (result.status !== "success") {
      setErrorMessage(result.status === "unavailable" ? result.reason : result.message);
      return;
    }

    setSuccessMessage("If an account exists for that email, a password reset link has been sent.");
  }

  async function handleUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = UpdatePasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Check your new password.");
      return;
    }

    setSubmitting(true);
    const result = await authService.updatePassword(parsed.data.password);
    setSubmitting(false);

    if (result.status !== "success") {
      setErrorMessage(result.status === "unavailable" ? result.reason : result.message);
      return;
    }

    setSuccessMessage("Your password has been updated. Redirecting to workspace...");
    setTimeout(() => {
      void navigate({ to: "/app/dashboard" });
    }, 1000);
  }

  return (
    <AuthShell
      title={mode === "request" ? "Reset your password" : "Choose a new password"}
      description={
        mode === "request"
          ? "We'll email you a secure link to reset your password."
          : "Enter a new password for your CurioX account."
      }
      footer={
        <p>
          Remembered it?{" "}
          <Link to="/login" className="auth-link">
            Back to sign in
          </Link>
        </p>
      }
    >
      {errorMessage && (
        <div role="alert" className="auth-alert auth-alert-error mb-4">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div role="status" className="auth-alert auth-alert-success mb-4">
          <CheckCircle2 size={16} />
          <span>{successMessage}</span>
        </div>
      )}

      {mode === "request" ? (
        <form className="auth-form" onSubmit={handleRequestReset} noValidate>
          <div className="auth-field">
            <Label htmlFor="reset-email">Account email</Label>
            <Input
              id="reset-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (
              <LoaderCircle className="loading-spinner" size={16} />
            ) : (
              <Mail size={16} />
            )}
            <span>{submitting ? "Sending link..." : "Send reset link"}</span>
          </Button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleUpdatePassword} noValidate>
          <div className="auth-field">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="auth-field">
            <Label htmlFor="confirm-new-password">Confirm new password</Label>
            <Input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (
              <LoaderCircle className="loading-spinner" size={16} />
            ) : (
              <KeyRound size={16} />
            )}
            <span>{submitting ? "Updating..." : "Update password"}</span>
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
