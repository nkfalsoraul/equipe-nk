import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    seed: "npx tsx prisma/seed.ts"
  },
  datasource: {
    // Usa a DATABASE_URL (Pooler, porta 6543) para o site rodar na Vercel
    url: env("postgresql://postgres.sirsbxnfwpmvekqiytmm:segurancenk77@aws-1-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true"),
  },
});