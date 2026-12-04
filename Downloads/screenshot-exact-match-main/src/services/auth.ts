import { sanitizeRedirectPath } from "@/lib/auth-redirect";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { signOutServerFn } from "@/services/session";
import type { ServiceResult } from "@/types/learning";

export { getCurrentSessionFn } from "@/services/session";

export function formatAuthErrorMessage(rawMessage: string | undefined, fallback: string): string {
  if (!rawMessage) return fallback;
  const normalized = rawMessage.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your credentials and try again.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Please verify your email address using the confirmation link in your inbox before signing in.";
  }
  if (normalized.includes("user already registered")) {
    return "An account with this email already exists. Try signing in or resetting your password.";
  }
  return rawMessage;
}

export const authService = {
  async signInWithPassword(input: {
    email: string;
    password: string;
  }): Promise<ServiceResult<{ userId: string }>> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        status: "unavailable",
        reason: "Supabase authentication is not configured in this environment.",
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email.trim(),
      password: input.password,
    });

    if (error || !data.user) {
      return {
        status: "error",
        message: formatAuthErrorMessage(
          error?.message,
          "Unable to sign in with those credentials.",
        ),
      };
    }

    return { status: "success", data: { userId: data.user.id } };
  },

  async signUpWithPassword(input: {
    fullName: string;
    email: string;
    password: string;
    redirectTo?: string;
  }): Promise<ServiceResult<{ needsEmailConfirmation: boolean }>> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        status: "unavailable",
        reason: "Supabase authentication is not configured in this environment.",
      };
    }

    const safeNext = sanitizeRedirectPath(input.redirectTo, "/app/onboarding");
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
        : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
        },
        ...(emailRedirectTo ? { emailRedirectTo } : {}),
      },
    });

    if (error) {
      return {
        status: "error",
        message: formatAuthErrorMessage(error.message, "Unable to create your account."),
      };
    }

    // When email enumeration protection is active, Supabase returns empty identities for existing users.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        status: "error",
        message:
          "An account with this email already exists. Try signing in or resetting your password.",
      };
    }

    return {
      status: "success",
      data: {
        needsEmailConfirmation: !data.session,
      },
    };
  },

  async signInWithGoogle(redirectTo?: string): Promise<ServiceResult<null>> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        status: "unavailable",
        reason: "Supabase authentication is not configured in this environment.",
      };
    }

    const safeNext = sanitizeRedirectPath(redirectTo, "/app/dashboard");
    const oauthRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
        : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        ...(oauthRedirectTo ? { redirectTo: oauthRedirectTo } : {}),
      },
    });

    if (error) {
      return { status: "error", message: error.message };
    }

    return { status: "success", data: null };
  },

  async requestPasswordReset(email: string): Promise<ServiceResult<null>> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        status: "unavailable",
        reason: "Supabase authentication is not configured in this environment.",
      };
    }

    const redirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      ...(redirectTo ? { redirectTo } : {}),
    });

    if (error) {
      return { status: "error", message: error.message };
    }

    return { status: "success", data: null };
  },

  async updatePassword(newPassword: string): Promise<ServiceResult<null>> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        status: "unavailable",
        reason: "Supabase authentication is not configured in this environment.",
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return { status: "error", message: error.message };
    }

    return { status: "success", data: null };
  },

  async signOut(): Promise<ServiceResult<null>> {
    const supabase = getSupabaseBrowserClient();
    let clientError: string | undefined;

    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) clientError = error.message;
    }

    try {
      await signOutServerFn();
    } catch {
      // Server cookie clearing is best-effort if network fails after client sign-out.
    }

    if (clientError) {
      return { status: "error", message: clientError };
    }

    return { status: "success", data: null };
  },
};
