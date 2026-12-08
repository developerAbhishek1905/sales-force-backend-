import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// Prisma CLI (migrate, db seed, studio) needs a DIRECT connection: Neon's pooled URL ("-pooler") can't hold
// the locks migrations use. The app itself (src/config/env.ts) keeps using the pooled DATABASE_URL.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL
if (!url) throw new Error('Set DATABASE_URL in backend/.env (with Neon also DATABASE_URL_UNPOOLED)')

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: { url },
})
