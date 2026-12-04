import { z } from "zod";

const emptyToUndefined = (value: unknown) => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const optionalHttpUrl = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .url("Must be a valid http(s) URL")
    .refine((value) => value.startsWith("https://") || value.startsWith("http://"), {
      message: "Must use http:// or https://",
    })
    .optional(),
);

const PLACEHOLDER_KEY_PATTERN = /^(YOUR_|<[^>]+>|REPLACE_ME|changeme$)/i;

const optionalApiKey = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .min(1)
    .refine((value) => !PLACEHOLDER_KEY_PATTERN.test(value), {
      message: "Placeholder detected — replace with your actual Supabase key",
    })
    .optional(),
);

const ClientEnvSchema = z.object({
  VITE_SUPABASE_URL: optionalHttpUrl,
  VITE_SUPABASE_ANON_KEY: optionalApiKey,
});

export type ClientEnv = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
};

export interface ClientEnvStatus {
  configured: boolean;
  valid: boolean;
  env: ClientEnv;
  missing: Array<"VITE_SUPABASE_URL" | "VITE_SUPABASE_ANON_KEY">;
  errors: string[];
}

/**
 * Validates public `VITE_*` Supabase variables without throwing when unconfigured.
 */
export function parseClientEnv(
  rawEnv: Record<string, unknown> = import.meta.env as Record<string, unknown>,
): ClientEnvStatus {
  const parsed = ClientEnvSchema.safeParse({
    VITE_SUPABASE_URL: rawEnv["VITE_SUPABASE_URL"],
    VITE_SUPABASE_ANON_KEY: rawEnv["VITE_SUPABASE_ANON_KEY"],
  });

  if (!parsed.success) {
    return {
      configured: false,
      valid: false,
      env: {},
      missing: [],
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "client_env"}: ${issue.message}`,
      ),
    };
  }

  const missing: Array<"VITE_SUPABASE_URL" | "VITE_SUPABASE_ANON_KEY"> = [];
  if (!parsed.data.VITE_SUPABASE_URL) missing.push("VITE_SUPABASE_URL");
  if (!parsed.data.VITE_SUPABASE_ANON_KEY) missing.push("VITE_SUPABASE_ANON_KEY");

  const env: ClientEnv = {
    ...(parsed.data.VITE_SUPABASE_URL !== undefined
      ? { supabaseUrl: parsed.data.VITE_SUPABASE_URL }
      : {}),
    ...(parsed.data.VITE_SUPABASE_ANON_KEY !== undefined
      ? { supabaseAnonKey: parsed.data.VITE_SUPABASE_ANON_KEY }
      : {}),
  };

  return {
    configured: missing.length === 0,
    valid: true,
    env,
    missing,
    errors: [],
  };
}

export function getClientEnv(): ClientEnvStatus {
  return parseClientEnv();
}
