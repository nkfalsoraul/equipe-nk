import { NextResponse } from 'next/server';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export async function POST(request: Request) {
  try {
    const { code } = await request.json();
    if (!code) return NextResponse.json({ error: 'Código não fornecido' }, { status: 400 });

    const accessCode = await prisma.accessCode.findUnique({
      where: { code: code.toUpperCase() },
      include: { user: true },
    });

    if (!accessCode || accessCode.used) {
      return NextResponse.json({ error: 'Código inválido ou já utilizado.' }, { status: 401 });
    }

    await prisma.accessCode.update({ where: { id: accessCode.id }, data: { used: true } });

    return NextResponse.json({ id: accessCode.user.id, name: accessCode.user.name, role: accessCode.user.cargo });
  } catch (error) {
    return NextResponse.json({ error: 'Erro interno no servidor' }, { status: 500 });
  }
}