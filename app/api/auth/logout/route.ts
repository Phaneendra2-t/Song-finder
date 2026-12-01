import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("token");
  return response;
}

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  return NextResponse.json({ user: user ?? null }, { status: 200 });
}
