import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/auth/session";

const SESSION_COOKIE_NAME = "ray_clinic_session";

function parseCookieValue(
  cookieHeader: string | null,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return undefined;
}

function isNextPrerenderError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest =
    "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : "";
  return (
    digest.includes("PRERENDER") || digest === "NEXT_HTTP_ERROR_FALLBACK;401"
  );
}

export async function GET(req: NextRequest) {
  let token: string | undefined;
  try {
    token =
      req.cookies.get(SESSION_COOKIE_NAME)?.value ??
      parseCookieValue(req.headers.get("cookie"), SESSION_COOKIE_NAME);
  } catch (error) {
    if (isNextPrerenderError(error)) {
      throw error;
    }
    token = parseCookieValue(req.headers.get("cookie"), SESSION_COOKIE_NAME);
  }

  try {
    const session = token ? await verifySessionToken(token) : null;

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    return NextResponse.json({
      user: {
        id: session.userId,
        email: session.email,
        role: session.role,
        fullNameEn: session.fullNameEn,
        fullNameAr: session.fullNameAr,
      },
    });
  } catch (error) {
    if (isNextPrerenderError(error)) {
      throw error;
    }
    console.error("GET /api/auth/me failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch session" },
      { status: 500 }
    );
  }
}
