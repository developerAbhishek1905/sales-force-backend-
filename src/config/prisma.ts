import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'
import { env } from './env.js'

// Single shared client for the whole app (Prisma 7 uses a driver adapter).
const adapter = new PrismaPg({ connectionString: env.databaseUrl })
export const prisma = new PrismaClient({ adapter })
