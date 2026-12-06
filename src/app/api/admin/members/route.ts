import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAuth, isAdmin } from "@/lib/auth";

const CARGOS = ["pescador", "ligador", "manda-chuva"];

export async function GET(request: Request) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  try {
    const users = await prisma.user.findMany({
      include: { accessCode: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(
      users.map(({ sessionToken, password, ...safe }) => safe)
    );
  } catch (error) {
    return NextResponse.json({ error: "Erro ao buscar membros" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  try {
    const { name, cargo } = await request.json();
    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "Nome é obrigatório" }, { status: 400 });
    }
    if (!CARGOS.includes(cargo)) {
      return NextResponse.json({ error: "Cargo inválido" }, { status: 400 });
    }

    const newUser = await prisma.user.create({ data: { name: name.trim(), cargo } });
    const newCode = `NK-${randomBytes(4).toString("hex").toUpperCase()}`;
    await prisma.accessCode.create({ data: { code: newCode, userId: newUser.id } });

    const { sessionToken, password, ...safe } = newUser;
    return NextResponse.json({ ...safe, accessCode: { code: newCode } });
  } catch (error) {
    return NextResponse.json({ error: "Erro ao criar membro" }, { status: 500 });
  }
}