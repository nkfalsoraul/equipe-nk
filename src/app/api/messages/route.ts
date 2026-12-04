import { NextResponse } from 'next/server';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export async function GET() {
  try {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const messages = await prisma.message.findMany({
      where: { createdAt: { gte: twentyFourHoursAgo } },
      orderBy: { createdAt: 'asc' },
      include: { author: true },
    });
    return NextResponse.json(messages);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar mensagens' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { content, authorId } = await request.json();
    if (!content || !authorId) {
      return NextResponse.json({ error: 'Mensagem e autor são obrigatórios' }, { status: 400 });
    }
    const newMessage = await prisma.message.create({
      data: { content, authorId },
      include: { author: true },
    });
    return NextResponse.json(newMessage);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao enviar mensagem' }, { status: 500 });
  }
}