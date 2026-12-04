import "@tanstack/react-start/server-only";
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

const optionalNonEmptyString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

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

const RawServerEnvSchema = z.object({
  SUPABASE_URL: optionalHttpUrl,
  VITE_SUPABASE_URL: optionalHttpUrl,
  SUPABASE_ANON_KEY: optionalApiKey,
  VITE_SUPABASE_ANON_KEY: optionalApiKey,
  SUPABASE_SERVICE_ROLE_KEY: optionalApiKey,
  APP_BASE_URL: optionalHttpUrl,
  LOVABLE_API_KEY: optionalNonEmptyString,
});

export type EnvConfigurationState = "configured" | "partial" | "unconfigured" | "invalid";

export interface ServerEnvConfig {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseServiceRoleKey?: string;
  appBaseUrl?: string;
  lovableApiKey?: string;
}

export interface ServerEnvValidationResult {
  status: EnvConfigurationState;
  config: ServerEnvConfig;
  missingCore: string[];
  missingOptional: string[];
  errors: string[];
}

function readDefaultServerEnv(): Record<string, unknown> {
  const processEnv =
    typeof process !== "undefined" && process.env ? (process.env as Record<string, unknown>) : {};
  const metaEnv =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env as unknown as Record<string, unknown>)
      : {};

  // Process env takes precedence over build-time Vite env defines.
  return { ...metaEnv, ...processEnv };
}

/**
 * Validates server-side environment variables safely without exposing raw secret values.
 */
export function parseServerEnv(
  rawEnv: Record<string, unknown> = readDefaultServerEnv(),
): ServerEnvValidationResult {
  const parsed = RawServerEnvSchema.safeParse({
    SUPABASE_URL: rawEnv["SUPABASE_URL"],
    VITE_SUPABASE_URL: rawEnv["VITE_SUPABASE_URL"],
    SUPABASE_ANON_KEY: rawEnv["SUPABASE_ANON_KEY"],
    VITE_SUPABASE_ANON_KEY: rawEnv["VITE_SUPABASE_ANON_KEY"],
    SUPABASE_SERVICE_ROLE_KEY: rawEnv["SUPABASE_SERVICE_ROLE_KEY"],
    APP_BASE_URL: rawEnv["APP_BASE_URL"],
    LOVABLE_API_KEY: rawEnv["LOVABLE_API_KEY"],
  });

  if (!parsed.success) {
    return {
      status: "invalid",
      config: {},
      missingCore: [],
      missingOptional: [],
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join(".") || "server_env"}: ${issue.message}`,
      ),
    };
  }

  const supabaseUrl = parsed.data.SUPABASE_URL ?? parsed.data.VITE_SUPABASE_URL;
  const supabaseAnonKey = parsed.data.SUPABASE_ANON_KEY ?? parsed.data.VITE_SUPABASE_ANON_KEY;
  const supabaseServiceRoleKey = parsed.data.SUPABASE_SERVICE_ROLE_KEY;
  const appBaseUrl = parsed.data.APP_BASE_URL;
  const lovableApiKey = parsed.data.LOVABLE_API_KEY;

  const missingCore: string[] = [];
  if (!supabaseUrl) missingCore.push("SUPABASE_URL (or VITE_SUPABASE_URL)");
  if (!supabaseAnonKey) missingCore.push("SUPABASE_ANON_KEY (or VITE_SUPABASE_ANON_KEY)");

  const missingOptional: string[] = [];
  if (!supabaseServiceRoleKey) missingOptional.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!lovableApiKey) missingOptional.push("LOVABLE_API_KEY");

  const config: ServerEnvConfig = {
    ...(supabaseUrl !== undefined ? { supabaseUrl } : {}),
    ...(supabaseAnonKey !== undefined ? { supabaseAnonKey } : {}),
    ...(supabaseServiceRoleKey !== undefined ? { supabaseServiceRoleKey } : {}),
    ...(appBaseUrl !== undefined ? { appBaseUrl } : {}),
    ...(lovableApiKey !== undefined ? { lovableApiKey } : {}),
  };

  let status: EnvConfigurationState = "configured";
  if (!supabaseUrl && !supabaseAnonKey && !supabaseServiceRoleKey) {
    status = "unconfigured";
  } else if (missingCore.length > 0) {
    status = "partial";
  }

  return {
    status,
    config,
    missingCore,
    missingOptional,
    errors: [],
  };
}

export function getServerEnv(): ServerEnvValidationResult {
  return parseServerEnv();
}

/**
 * Returns validated Supabase connection values or throws a non-secret configuration error.
 */
export function requireServerSupabaseEnv(): {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey?: string;
} {
  const result = getServerEnv();
  if (result.status === "invalid") {
    throw new Error(`Invalid server environment configuration: ${result.errors.join("; ")}`);
  }
  if (!result.config.supabaseUrl || !result.config.supabaseAnonKey) {
    throw new Error(
      `Supabase server environment is not configured. Missing: ${result.missingCore.join(", ")}`,
    );
  }
  return {
    supabaseUrl: result.config.supabaseUrl,
    supabaseAnonKey: result.config.supabaseAnonKey,
    ...(result.config.supabaseServiceRoleKey !== undefined
      ? { supabaseServiceRoleKey: result.config.supabaseServiceRoleKey }
      : {}),
  };
}
