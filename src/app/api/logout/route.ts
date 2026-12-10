import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

export async function POST(request: Request) {
  const auth = await getAuth(request);
  if (auth) {
    await prisma.user.update({ where: { id: auth.id }, data: { sessionToken: null } });
  }

  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
}