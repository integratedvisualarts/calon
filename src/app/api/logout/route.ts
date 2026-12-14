import { NextResponse } from "next/server";
import { SESSION_COOKIE, WORKSPACE_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  if (process.env.CALON_PILOT_MODE === "1") return NextResponse.json({error:"Demo mode disabled"},{status:404});
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(WORKSPACE_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
