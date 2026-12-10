import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const messages = await prisma.message.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "asc" },
      include: { author: { select: { id: true, name: true } } },
    });
    return NextResponse.json(messages);
  } catch (error) {
    return NextResponse.json({ error: "Erro ao buscar mensagens" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const { content } = await request.json();
    if (!content || typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ error: "Mensagem vazia" }, { status: 400 });
    }
    if (content.length > 1000) {
      return NextResponse.json({ error: "Mensagem muito longa" }, { status: 400 });
    }

    const message = await prisma.message.create({
      data: { content: content.trim(), authorId: auth.id },
      include: { author: { select: { id: true, name: true } } },
    });
    return NextResponse.json(message);
  } catch (error) {
    return NextResponse.json({ error: "Erro ao enviar mensagem" }, { status: 500 });
  }
}