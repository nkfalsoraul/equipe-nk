import { prisma } from "@/lib/prisma";

export async function getAuth(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;

  const user = await prisma.user.findUnique({ where: { sessionToken: token } });
  if (!user || user.status !== "ACTIVE") return null;
  return user;
}

export function isAdmin(user: { cargo: string }) {
  return user.cargo === "Admin" || user.cargo === "manda-chuva";
}