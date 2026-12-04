import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, LoaderCircle, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService } from "@/services/auth";
import { AuthShell } from "./auth-shell";

const SignupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name (at least 2 characters).").max(100),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function SignupForm() {
  const navigate = useNavigate();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = SignupSchema.safeParse({ fullName, email, password, confirmPassword });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Check your registration details.");
      return;
    }

    setSubmitting(true);
    const result = await authService.signUpWithPassword({
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/app/onboarding",
    });
    setSubmitting(false);

    if (result.status === "unavailable") {
      setErrorMessage(result.reason);
      return;
    }
    if (result.status === "error") {
      setErrorMessage(result.message);
      return;
    }

    if (result.data.needsEmailConfirmation) {
      setConfirmationSent(true);
      return;
    }

    await router.invalidate();
    await navigate({ to: "/app/onboarding" });
  }

  return (
    <AuthShell
      title="Create your account"
      description="Start your personalized learning journey on CurioX."
      footer={
        <p>
          Already have an account?{" "}
          <Link to="/login" className="auth-link">
            Sign in
          </Link>
        </p>
      }
    >
      {confirmationSent ? (
        <div className="auth-confirmation">
          <div className="auth-alert auth-alert-success">
            <CheckCircle2 size={18} />
            <div>
              <strong>Check your inbox</strong>
              <p>
                We sent a verification link to <strong>{email}</strong>. Confirm your email to
                continue to academic onboarding.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">Return to sign in</Link>
          </Button>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {errorMessage && (
            <div role="alert" className="auth-alert auth-alert-error">
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="auth-field">
            <Label htmlFor="signup-name">Name / Display name</Label>
            <Input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="auth-field">
            <Label htmlFor="signup-email">Email</Label>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="auth-field">
            <Label htmlFor="signup-password">Password</Label>
            <Input
              id="signup-password"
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
            <Label htmlFor="signup-confirm">Confirm password</Label>
            <Input
              id="signup-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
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
              <UserPlus size={16} />
            )}
            <span>{submitting ? "Creating account..." : "Create account"}</span>
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
