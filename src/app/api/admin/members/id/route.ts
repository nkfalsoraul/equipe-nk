import { NextResponse } from 'next/server';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// A tipagem do Next.js 15 exige que params seja uma Promise
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params; // <--- Await é obrigatório

    // 1. Deleta o código de acesso
    await prisma.accessCode.deleteMany({
      where: { userId: id },
    });

    // 2. Deleta as mensagens do usuário
    await prisma.message.deleteMany({
      where: { authorId: id },
    });

    // 3. Deleta os registros do usuário
    await prisma.record.deleteMany({
      where: { authorId: id },
    });

    // 4. Deleta o usuário
    await prisma.user.delete({
      where: { id: id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Erro ao excluir membro' }, { status: 500 });
  }
}