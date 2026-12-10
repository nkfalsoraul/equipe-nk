import { NextResponse } from "next/server";
import { getAuth, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await getAuth(request);

  if (!auth) {
    const res = NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
    return res;
  }

  const res = NextResponse.json({ id: auth.id, name: auth.name, role: auth.cargo });
  // renova o cookie e converte sessões antigas, que só tinham o token no aparelho
  if (auth.sessionToken) {
    res.cookies.set(SESSION_COOKIE, auth.sessionToken, sessionCookieOptions);
  }
  return res;
}