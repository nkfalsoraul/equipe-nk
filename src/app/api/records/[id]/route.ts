import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth, isAdmin } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  try {
    const { id } = await params;
    const { comment } = await request.json();

    if (typeof comment !== "string") {
      return NextResponse.json({ error: "Comentário inválido" }, { status: 400 });
    }
    const text = comment.trim();
    if (text.length > 500) {
      return NextResponse.json({ error: "O comentário passou de 500 caracteres" }, { status: 400 });
    }

    const exists = await prisma.record.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return NextResponse.json({ error: "Registro não encontrado" }, { status: 404 });

    const updated = await prisma.record.update({
      where: { id },
      data: text
        ? { adminComment: text, adminCommentBy: auth.name, adminCommentAt: new Date() }
        : { adminComment: null, adminCommentBy: null, adminCommentAt: null },
      select: { adminComment: true, adminCommentBy: true, adminCommentAt: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: "Erro ao salvar comentário" }, { status: 500 });
  }
}