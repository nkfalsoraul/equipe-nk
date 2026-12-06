import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAuth, isAdmin } from "@/lib/auth";

const CARGOS = ["pescador", "ligador", "manda-chuva"];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  try {
    const { id } = await params;
    const { action, cargo } = await request.json();
    const isSelf = id === auth.id;

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: "Membro não encontrado" }, { status: 404 });

    if (action === "suspend") {
      if (isSelf) return NextResponse.json({ error: "Você não pode suspender a si mesmo" }, { status: 400 });
      await prisma.user.update({ where: { id }, data: { status: "SUSPENDED", sessionToken: null } });
      return NextResponse.json({ success: true });
    }

    if (action === "reactivate") {
      await prisma.user.update({ where: { id }, data: { status: "ACTIVE" } });
      return NextResponse.json({ success: true });
    }

    if (action === "setCargo") {
      if (isSelf) return NextResponse.json({ error: "Você não pode alterar o seu próprio cargo" }, { status: 400 });
      if (!CARGOS.includes(cargo)) return NextResponse.json({ error: "Cargo inválido" }, { status: 400 });
      await prisma.user.update({ where: { id }, data: { cargo } });
      return NextResponse.json({ success: true });
    }

    if (action === "newCode") {
      const code = `NK-${randomBytes(4).toString("hex").toUpperCase()}`;
      await prisma.accessCode.upsert({
        where: { userId: id },
        update: { code, used: false },
        create: { code, userId: id },
      });
      // o código antigo deixa de valer e a sessão aberta da pessoa é derrubada
      if (!isSelf) {
        await prisma.user.update({ where: { id }, data: { sessionToken: null } });
      }
      return NextResponse.json({ code });
    }

    return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: "Erro ao atualizar membro" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ error: "Sem permissão" }, { status: 403 });

  try {
    const { id } = await params;
    if (id === auth.id) {
      return NextResponse.json({ error: "Você não pode excluir a si mesmo" }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.jobMember.deleteMany({ where: { userId: id } }),
      prisma.accessCode.deleteMany({ where: { userId: id } }),
      prisma.message.deleteMany({ where: { authorId: id } }),
      prisma.record.deleteMany({ where: { authorId: id } }),
      prisma.user.delete({ where: { id } }),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Erro ao excluir membro" }, { status: 500 });
  }
}