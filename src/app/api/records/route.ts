import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth, isAdmin } from "@/lib/auth";

async function getDefaults() {
  let job = await prisma.job.findFirst({
    orderBy: { createdAt: "asc" },
    include: { roles: { orderBy: { orderIndex: "asc" } } },
  });

  if (!job) {
    job = await prisma.job.create({
      data: {
        name: "Acidente",
        description: "Registro de ocorrências",
        roles: { create: { name: "Pescador" } },
      },
      include: { roles: { orderBy: { orderIndex: "asc" } } },
    });
  }

  let role = job.roles[0];
  if (!role) {
    role = await prisma.role.create({ data: { jobId: job.id, name: "Pescador" } });
  }

  return { jobId: job.id, roleId: role.id };
}

export async function GET(request: Request) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!isAdmin(auth) && auth.cargo !== "ligador") {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }

  try {
    const records = await prisma.record.findMany({
      orderBy: { createdAt: "desc" },
      include: { author: { select: { id: true, name: true } } },
    });
    return NextResponse.json(records);
  } catch (error) {
    return NextResponse.json({ error: "Erro ao buscar registros" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await getAuth(request);
  if (!auth) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  try {
    const { plate, location, date, time, specification, photoUrl } = await request.json();

    if (!plate || !location || !date || !time || !specification) {
      return NextResponse.json({ error: "Preencha todos os campos" }, { status: 400 });
    }
    if (
      String(plate).length > 20 ||
      String(location).length > 200 ||
      String(specification).length > 300
    ) {
      return NextResponse.json({ error: "Algum campo passou do tamanho máximo" }, { status: 400 });
    }
    if (photoUrl && String(photoUrl).length > 4_000_000) {
      return NextResponse.json({ error: "A foto é grande demais" }, { status: 413 });
    }

    const { jobId, roleId } = await getDefaults();

    const record = await prisma.record.create({
      data: {
        plate: String(plate).trim().toUpperCase(),
        location: String(location).trim(),
        date: String(date),
        time: String(time),
        specification: String(specification).trim(),
        photoUrl: photoUrl || null,
        jobId,
        roleId,
        authorId: auth.id,
      },
    });

    return NextResponse.json({ id: record.id });
  } catch (error) {
    return NextResponse.json({ error: "Erro ao salvar registro" }, { status: 500 });
  }
}