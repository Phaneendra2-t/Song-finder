import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest, JWTPayload } from "./auth";

export function withAuth(
  handler: (req: NextRequest, user: JWTPayload) => Promise<NextResponse>
) {
  return async (req: NextRequest) => {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handler(req, user);
  };
}

export function withOptionalAuth(
  handler: (req: NextRequest, user: JWTPayload | null) => Promise<NextResponse>
) {
  return async (req: NextRequest) => {
    const user = getUserFromRequest(req);
    return handler(req, user);
  };
}

export function apiError(message: string, status = 500): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function apiSuccess<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}
