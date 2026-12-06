import { NextResponse } from 'next/server';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// O Next.js 14 exige que o segundo parâmetro seja tipado como { params: { id: string } }
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = params.id;

    // 1. Deleta o código de acesso
    await prisma.accessCode.deleteMany({
      where: { userId: userId },
    });

    // 2. Deleta as mensagens do usuário
    await prisma.message.deleteMany({
      where: { authorId: userId },
    });

    // 3. Deleta os registros do usuário
    await prisma.record.deleteMany({
      where: { authorId: userId },
    });

    // 4. Deleta o usuário
    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Erro ao excluir membro' }, { status: 500 });
  }
}