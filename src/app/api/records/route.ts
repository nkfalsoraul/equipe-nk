import { NextResponse } from 'next/server';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export async function GET() {
  try {
    const records = await prisma.record.findMany({
      orderBy: { createdAt: 'desc' },
      include: { author: true },
    });
    return NextResponse.json(records);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar registros' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { plate, location, date, authorId, photoUrl } = body;

    let author = await prisma.user.findUnique({ where: { id: authorId } });
    if (!author) {
      author = await prisma.user.create({
        data: { id: authorId, name: "Dev Teste", cargo: "Admin" }
      });
    }

    let job = await prisma.job.findFirst();
    let role = await prisma.role.findFirst();

    if (!job) {
      job = await prisma.job.create({ data: { name: "Acidente", description: "Registro de ocorrências." } });
    }
    if (!role) {
      role = await prisma.role.create({ data: { jobId: job.id, name: "Ligador" } });
    }

    const newRecord = await prisma.record.create({
      data: { 
        plate, 
        location, 
        date, 
        authorId: author.id,
        jobId: job.id,
        roleId: role.id,
        photoUrl 
      },
    });

    return NextResponse.json(newRecord);
  } catch (error) {
    console.error("Erro detalhado:", error);
    return NextResponse.json({ error: 'Erro ao salvar registro' }, { status: 500 });
  }
}