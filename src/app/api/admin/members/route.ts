import { NextResponse } from 'next/server';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export async function GET() {
  try {
    const users = await prisma.user.findMany({ include: { accessCode: true } });
    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar membros' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { name, cargo } = await request.json();
    const newUser = await prisma.user.create({ data: { name, cargo } });

    const newCode = `NK-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    await prisma.accessCode.create({ data: { code: newCode, userId: newUser.id, used: false } });

    return NextResponse.json({ ...newUser, accessCode: { code: newCode } });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao criar membro' }, { status: 500 });
  }
}