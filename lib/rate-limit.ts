import { NextRequest, NextResponse } from "next/server";

interface RateLimitStore {
  [key: string]: { count: number; resetAt: number };
}

const store: RateLimitStore = {};

export function rateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60_000
): boolean {
  const now = Date.now();
  const key = identifier;

  if (!store[key] || store[key].resetAt < now) {
    store[key] = { count: 1, resetAt: now + windowMs };
    return true; // allowed
  }

  if (store[key].count >= limit) {
    return false; // rate limited
  }

  store[key].count++;
  return true;
}

export function getRateLimitIdentifier(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0] : "unknown";
  return ip;
}

export function withRateLimit(
  handler: (req: NextRequest) => Promise<NextResponse>,
  limit: number = 10
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const id = getRateLimitIdentifier(req);
    if (!rateLimit(id, limit)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }
    return handler(req);
  };
}
