import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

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

    const usedMessage = "Este código já foi utilizado. Peça um novo código ao administrador.";
    if (accessCode.used) {
      return NextResponse.json({ error: usedMessage }, { status: 401 });
    }

    // marca como usado só se ainda não estava (evita uso simultâneo do mesmo código)
    const claimed = await prisma.accessCode.updateMany({
      where: { id: accessCode.id, used: false },
      data: { used: true },
    });
    if (claimed.count === 0) {
      return NextResponse.json({ error: usedMessage }, { status: 401 });
    }

    const token = randomBytes(32).toString("hex");
    await prisma.user.update({
      where: { id: accessCode.user.id },
      data: { sessionToken: token },
    });

    const res = NextResponse.json({
      id: accessCode.user.id,
      name: accessCode.user.name,
      role: accessCode.user.cargo,
    });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return res;
  } catch (error) {
    return NextResponse.json({ error: "Erro interno no servidor" }, { status: 500 });
  }
}