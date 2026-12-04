import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    seed: "npx tsx prisma/seed.ts" // <--- Mude para tsx aqui
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
