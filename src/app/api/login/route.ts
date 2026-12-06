import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { code } = await request.json();
    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Código não fornecido" }, { status: 400 });
    }

    const accessCode = await prisma.accessCode.findUnique({
      where: { code: code.trim().toUpperCase() },
      include: { user: true },
    });

    if (!accessCode) {
      return NextResponse.json({ error: "Código inválido." }, { status: 401 });
    }
    if (accessCode.user.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Acesso suspenso. Fale com o administrador." },
        { status: 403 }
      );
    }

    const token = randomBytes(32).toString("hex");
    await prisma.user.update({
      where: { id: accessCode.user.id },
      data: { sessionToken: token },
    });

    return NextResponse.json({
      id: accessCode.user.id,
      name: accessCode.user.name,
      role: accessCode.user.cargo,
      token,
    });
  } catch (error) {
    return NextResponse.json({ error: "Erro interno no servidor" }, { status: 500 });
  }
}