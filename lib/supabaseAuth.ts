interface AuthEndpointPayload {
  user?: { id: string; email?: string };
  id?: string;
  email?: string;
  access_token?: string;
  msg?: string;
  error_description?: string;
  message?: string;
}

type SupabaseCallResult =
  | { reachable: true; ok: boolean; status: number; payload: AuthEndpointPayload; errorText?: string }
  | { reachable: false; detail: string };

export function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") || "";
}

export function getServerApiKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    ""
  );
}

export async function callAuthEndpoint(
  supabaseUrl: string,
  endpointPath: string,
  apiKey: string,
  body: Record<string, unknown>,
  fallbackError: string
): Promise<SupabaseCallResult> {
  try {
    const res = await fetch(`${supabaseUrl}${endpointPath}`, {
      method: "POST",
      headers: {
        apikey: apiKey,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify(body),
    });
    const payload = (await res.json().catch(() => ({}))) as AuthEndpointPayload;
    const errorText =
      payload.error_description || payload.msg || payload.message || fallbackError;
    return { reachable: true, ok: res.ok, status: res.status, payload, errorText };
  } catch (error) {
    return {
      reachable: false,
      detail: error instanceof Error ? error.message : "Network error",
    };
  }
}

export const MAGIC_VERIFIER_COOKIE = "lfd_magic_verifier";

export function authOrigin(): URL | null {
  try {
    const origin = new URL(process.env.LFD_AUTH_ORIGIN ?? "");
    if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) return null;
    const localhost = ["localhost", "127.0.0.1"].includes(origin.hostname);
    if (origin.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && localhost && origin.protocol === "http:")) return null;
    return origin;
  } catch {
    return null;
  }
}
