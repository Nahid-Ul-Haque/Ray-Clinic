import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { getSession, type SessionPayload } from "./session";

export class AuthError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 401, code = "UNAUTHORIZED") {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Authentication required", 401, "UNAUTHORIZED");
  }
  return session;
}

export async function requireRole(
  allowedRoles: readonly Role[]
): Promise<SessionPayload> {
  const session = await requireSession();
  if (!allowedRoles.includes(session.role)) {
    throw new AuthError(
      "You do not have permission to perform this action",
      403,
      "FORBIDDEN"
    );
  }
  return session;
}

export function authErrorResponse(error: AuthError): NextResponse {
  return NextResponse.json(
    { error: error.message, code: error.code },
    { status: error.statusCode }
  );
}
