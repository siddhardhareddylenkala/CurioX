import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseClientEnv } from "@/lib/env.client";
import { parseServerEnv } from "@/lib/env.server";
import { checkSupabaseHealth } from "@/lib/supabase.server";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Client environment validation", () => {
  it("reports unconfigured cleanly when public VITE_* variables are absent", () => {
    const result = parseClientEnv({});
    expect(result.configured).toBe(false);
    expect(result.valid).toBe(true);
    expect(result.missing).toEqual(["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"]);
  });

  it("rejects invalid Supabase URLs", () => {
    const result = parseClientEnv({
      VITE_SUPABASE_URL: "not-a-url",
      VITE_SUPABASE_ANON_KEY: "anon-key",
    });
    expect(result.configured).toBe(false);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("accepts valid public Supabase variables", () => {
    const result = parseClientEnv({
      VITE_SUPABASE_URL: "https://demo-project.supabase.co",
      VITE_SUPABASE_ANON_KEY: "public-anon-key",
    });
    expect(result.configured).toBe(true);
    expect(result.valid).toBe(true);
    expect(result.env.supabaseUrl).toBe("https://demo-project.supabase.co");
    expect(result.env.supabaseAnonKey).toBe("public-anon-key");
  });
});

describe("Server environment validation", () => {
  it("reports unconfigured when no Supabase variables are provided", () => {
    const result = parseServerEnv({});
    expect(result.status).toBe("unconfigured");
    expect(result.missingCore).toEqual([
      "SUPABASE_URL (or VITE_SUPABASE_URL)",
      "SUPABASE_ANON_KEY (or VITE_SUPABASE_ANON_KEY)",
    ]);
  });

  it("supports VITE_* fallback and prioritizes server-specific overrides", () => {
    const fallbackResult = parseServerEnv({
      VITE_SUPABASE_URL: "https://fallback.supabase.co",
      VITE_SUPABASE_ANON_KEY: "fallback-anon",
    });
    expect(fallbackResult.status).toBe("configured");
    expect(fallbackResult.config.supabaseUrl).toBe("https://fallback.supabase.co");

    const overrideResult = parseServerEnv({
      VITE_SUPABASE_URL: "https://fallback.supabase.co",
      SUPABASE_URL: "https://server.supabase.co",
      SUPABASE_ANON_KEY: "server-anon",
      SUPABASE_SERVICE_ROLE_KEY: "secret-role-key",
      LOVABLE_API_KEY: "secret-ai-key",
    });
    expect(overrideResult.status).toBe("configured");
    expect(overrideResult.config.supabaseUrl).toBe("https://server.supabase.co");
    expect(overrideResult.missingOptional).toEqual([]);
  });

  it("never echoes secret values in validation error messages", () => {
    const secretLikeUrl = "ftp://super-secret-value.internal";
    const result = parseServerEnv({
      SUPABASE_URL: secretLikeUrl,
      SUPABASE_SERVICE_ROLE_KEY: "do-not-leak-me",
    });
    expect(result.status).toBe("invalid");
    expect(result.errors.join(" ")).not.toContain("super-secret-value");
    expect(result.errors.join(" ")).not.toContain("do-not-leak-me");
  });

  it("rejects placeholder API keys without echoing their values", () => {
    const clientRes = parseClientEnv({
      VITE_SUPABASE_URL: "https://example.supabase.co",
      VITE_SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
    });
    expect(clientRes.valid).toBe(false);
    expect(clientRes.errors.join(" ")).not.toContain("YOUR_SUPABASE_ANON_KEY");

    const serverRes = parseServerEnv({
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
    });
    expect(serverRes.status).toBe("invalid");
    expect(serverRes.errors.join(" ")).not.toContain("YOUR_SUPABASE_ANON_KEY");
  });
});

describe("Supabase health check", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_ANON_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("LOVABLE_API_KEY", "");
  });

  it("returns unconfigured without making network requests when env is missing", async () => {
    const mockFetch = vi.fn();
    const health = await checkSupabaseHealth(mockFetch as unknown as typeof fetch);
    expect(health.status).toBe("unconfigured");
    expect(health.reachable).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends apikey and Authorization Bearer headers for legacy JWT keys", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.sig");

    const mockFetch = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const health = await checkSupabaseHealth(mockFetch as unknown as typeof fetch);

    expect(health.status).toBe("reachable");
    expect(health.reachable).toBe(true);
    expect(health.httpStatus).toBe(200);
    expect(mockFetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/health",
      expect.objectContaining({
        method: "GET",
        headers: {
          apikey: "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.sig",
          Authorization: "Bearer eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.sig",
        },
      }),
    );
  });

  it("sends only apikey header for sb_publishable_ keys", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "sb_publishable_demo_key_123");

    const mockFetch = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const health = await checkSupabaseHealth(mockFetch as unknown as typeof fetch);

    expect(health.status).toBe("reachable");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/health",
      expect.objectContaining({
        method: "GET",
        headers: {
          apikey: "sb_publishable_demo_key_123",
        },
      }),
    );
  });

  it("surfaces safe Supabase JSON error detail when health endpoint returns HTTP 401", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.bad");

    const mockFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            message: "Invalid API key",
            hint: "Double check your Supabase anon key.",
          }),
          { status: 401, headers: { "content-type": "application/json" } },
        ),
    );
    const health = await checkSupabaseHealth(mockFetch as unknown as typeof fetch);

    expect(health.status).toBe("unreachable");
    expect(health.reachable).toBe(false);
    expect(health.httpStatus).toBe(401);
    expect(health.message).toContain("HTTP 401");
    expect(health.message).toContain("Invalid API key");
  });
});
