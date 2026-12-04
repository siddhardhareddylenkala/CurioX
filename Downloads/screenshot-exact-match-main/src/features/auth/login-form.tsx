import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { AlertCircle, LoaderCircle, LogIn } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sanitizeRedirectPath } from "@/lib/auth-redirect";
import { authService } from "@/services/auth";
import { AuthShell } from "./auth-shell";

const LoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export function LoginForm({
  redirectTo,
  callbackError,
}: {
  redirectTo?: string;
  callbackError?: string;
}) {
  const navigate = useNavigate();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (callbackError === "auth_callback_failed") {
      return "Authentication link expired or could not be verified. Please sign in again.";
    }
    if (callbackError === "unconfigured") {
      return "Supabase authentication is not configured yet.";
    }
    return null;
  });
  const [submitting, setSubmitting] = useState(false);

  const safeRedirect = sanitizeRedirectPath(redirectTo, "/app/dashboard");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = LoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Check your sign-in details.");
      return;
    }

    setSubmitting(true);
    const result = await authService.signInWithPassword(parsed.data);
    setSubmitting(false);

    if (result.status === "unavailable") {
      setErrorMessage(result.reason);
      return;
    }
    if (result.status === "error") {
      setErrorMessage(result.message);
      return;
    }

    await router.invalidate();
    await navigate({ to: safeRedirect });
  }

  async function handleGoogleLogin() {
    setErrorMessage(null);
    setSubmitting(true);
    const result = await authService.signInWithGoogle(safeRedirect);
    if (result.status !== "success") {
      setSubmitting(false);
      setErrorMessage(result.status === "unavailable" ? result.reason : result.message);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to access your CurioX learning workspace."
      footer={
        <p>
          New to CurioX?{" "}
          <Link to="/signup" className="auth-link">
            Create an account
          </Link>
        </p>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {errorMessage && (
          <div role="alert" className="auth-alert auth-alert-error">
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="auth-field">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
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
          <div className="auth-field-header">
            <Label htmlFor="login-password">Password</Label>
            <Link to="/reset-password" className="auth-link-muted">
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? (
            <LoaderCircle className="loading-spinner" size={16} />
          ) : (
            <LogIn size={16} />
          )}
          <span>{submitting ? "Signing in..." : "Sign in"}</span>
        </Button>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={submitting}
          onClick={handleGoogleLogin}
        >
          <span>Continue with Google</span>
        </Button>
      </form>
    </AuthShell>
  );
}
