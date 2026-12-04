import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import 'dotenv/config'

const adapter = new PrismaPg({ connectionString: process.env.DIRECT_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  // 1. Criar um Trabalho
  const job = await prisma.job.create({
    data: {
      name: "Trabalho 01 - Design",
      description: "Criação de identidades visuais e landing pages.",
      roles: {
        create: [
          { name: "Diretor de Arte", orderIndex: 1 },
          { name: "Designer UI/UX", orderIndex: 2 }
        ]
      }
    }
  })

  // 2. Criar um Administrador
  const admin = await prisma.user.create({
    data: {
      name: "Nicollas Admin",
      cargo: "Admin",
    }
  })

  // 3. Criar Código de Acesso para o Admin
  await prisma.accessCode.create({
    data: {
      code: "ADMIN-1234",
      userId: admin.id
    }
  })

  // 4. Criar um Membro comum
  const member = await prisma.user.create({
    data: {
      name: "João Silva",
      cargo: "Member",
    }
  })

  await prisma.accessCode.create({
    data: {
      code: "MEMBRO-5678",
      userId: member.id
    }
  })

  // 5. Vincular membro ao trabalho e função
  const role = await prisma.role.findFirst({ where: { jobId: job.id }});
  if (role) {
    await prisma.jobMember.create({
      data: {
        userId: member.id,
        jobId: job.id,
        roleId: role.id
      }
    })
  }
}

main()
  .then(async () => { await prisma.$disconnect() })
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1) })