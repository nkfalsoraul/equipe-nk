import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "nk_session";

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

function getTokens(request: Request) {
  const tokens: string[] = [];

  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (match) {
    const value = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
    if (value) tokens.push(value);
  }

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Bearer ")) {
    const value = header.slice(7).trim();
    if (value) tokens.push(value);
  }

  return tokens;
}

export async function getAuth(request: Request) {
  for (const token of getTokens(request)) {
    const user = await prisma.user.findUnique({ where: { sessionToken: token } });
    if (user && user.status === "ACTIVE") return user;
  }
  return null;
}

export function isAdmin(user: { cargo: string }) {
  return user.cargo === "Admin" || user.cargo === "manda-chuva";
}