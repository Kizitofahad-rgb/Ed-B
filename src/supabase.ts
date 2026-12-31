import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

export const BOOTSTRAP_ADMIN_EMAIL = "kizitofahad665@gmail.com";

export interface AppAuthUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
}

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

function normalizeSupabaseUrl(raw: string): string {
  if (!raw) return "";
  const candidate =
    !raw.startsWith("http://") && !raw.startsWith("https://") && raw.includes(".supabase.co")
      ? `https://${raw}`
      : raw;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
    return "";
  } catch {
    return "";
  }
}

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = rawSupabaseAnonKey;

function createSafeSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  try {
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.error(
      "Could not initialize Supabase client — check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY:",
      err instanceof Error ? err.message : String(err),
    );
    return null;
  }
}

export const supabase: SupabaseClient | null = createSafeSupabaseClient();
export const isSupabaseConfigured = Boolean(supabase);

export function mapSupabaseUser(user: User | null | undefined): AppAuthUser | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    typeof meta.full_name === "string"
      ? meta.full_name
      : typeof meta.name === "string"
        ? meta.name
        : null;
  const avatar =
    typeof meta.avatar_url === "string"
      ? meta.avatar_url
      : typeof meta.picture === "string"
        ? meta.picture
        : null;
  return {
    uid: user.id,
    email: user.email ?? null,
    emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at),
    displayName: fullName,
    photoURL: avatar,
  };
}

export function isBootstrapAdminUser(user: AppAuthUser | null | undefined): boolean {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    typeof user.email === "string" &&
    user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );
}

export function formatSupabaseAuthError(error: unknown): { message: string; isCancel: boolean } {
  const rawMessage = error instanceof Error ? error.message : String(error ?? "");
  const lower = rawMessage.toLowerCase();
  const origin = typeof window !== "undefined" ? window.location.origin : "this site";

  if (rawSupabaseUrl && !supabaseUrl) {
    return {
      isCancel: false,
      message:
        "VITE_SUPABASE_URL is not a valid Project URL. Paste the https:// Project URL from Supabase Dashboard → Project Settings → API.",
    };
  }
  if (!isSupabaseConfigured) {
    return {
      isCancel: false,
      message:
        "Supabase is not configured on this deployment yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment settings and redeploy.",
    };
  }
  if (lower.includes("provider is not enabled") || lower.includes("unsupported provider")) {
    return {
      isCancel: false,
      message:
        "Google sign-in is disabled in Supabase. Enable it under Authentication → Providers → Google.",
    };
  }
  if (lower.includes("redirect") && lower.includes("not allowed")) {
    return {
      isCancel: false,
      message: `Add "${origin}/**" to Supabase → Authentication → URL Configuration → Redirect URLs.`,
    };
  }
  if (lower.includes("cancelled") || lower.includes("canceled") || lower.includes("closed")) {
    return {
      isCancel: true,
      message: "Sign-in was cancelled before finishing.",
    };
  }
  if (lower.includes("network") || lower.includes("failed to fetch")) {
    return {
      isCancel: false,
      message: "Network error reaching Supabase Auth. Check your connection and try again.",
    };
  }
  if (lower.includes("invalid api key") || lower.includes("invalid jwt")) {
    return {
      isCancel: false,
      message:
        "The configured VITE_SUPABASE_ANON_KEY appears invalid. Copy the anon/public key from Supabase → Project Settings → API.",
    };
  }
  return {
    isCancel: false,
    message: rawMessage || "Could not complete Google sign-in.",
  };
}

export async function signInWithGoogleOAuth(): Promise<void> {
  if (typeof window === "undefined") {
    throw new Error("Sign-in is only available in the browser.");
  }
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase is not configured on this deployment yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment settings and redeploy.",
    );
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) throw error;
}

export async function signOutFromSupabase(): Promise<void> {
  if (typeof window === "undefined" || !supabase) return;
  await supabase.auth.signOut();
}

let connectionTested = false;

export async function testSupabaseConnection(): Promise<boolean> {
  if (typeof window === "undefined" || connectionTested || !supabase) {
    return isSupabaseConfigured;
  }
  connectionTested = true;
  try {
    const { error } = await supabase.from("meta").select("key").limit(1);
    if (error) {
      console.warn(
        "Supabase check returned an error (run supabase/schema.sql if fresh):",
        error.message,
      );
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
