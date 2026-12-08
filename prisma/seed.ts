import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '../src/generated/prisma/client.js'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })

// Sample India address data (state > district > city > pincode)
const data = [
  { state: ['Punjab', '03'], district: 'Ludhiana', city: 'Ludhiana', pincode: '141001' },
  { state: ['Punjab', '03'], district: 'Amritsar', city: 'Amritsar', pincode: '143001' },
  { state: ['Haryana', '06'], district: 'Gurugram', city: 'Gurugram', pincode: '122001' },
  { state: ['Delhi', '07'], district: 'New Delhi', city: 'New Delhi', pincode: '110001' },
  { state: ['Uttar Pradesh', '09'], district: 'Lucknow', city: 'Lucknow', pincode: '226001' },
  { state: ['Maharashtra', '27'], district: 'Pune', city: 'Pune', pincode: '411001' },
  { state: ['Rajasthan', '08'], district: 'Jaipur', city: 'Jaipur', pincode: '302001' },
]

async function main() {
  const india = await prisma.country.upsert({
    where: { code: 'IN' }, update: {}, create: { code: 'IN', name: 'India', phoneCode: '+91', createdBy: 'System' },
  })

  for (const row of data) {
    const [name, gstCode] = row.state
    const state = await prisma.state.upsert({
      where: { countryId_name: { countryId: india.id, name } }, update: { gstCode }, create: { name, gstCode, countryId: india.id, createdBy: 'System' },
    })
    const district = await prisma.district.upsert({
      where: { stateId_name: { stateId: state.id, name: row.district } }, update: {}, create: { name: row.district, stateId: state.id, createdBy: 'System' },
    })
    const city = await prisma.city.upsert({
      where: { districtId_name: { districtId: district.id, name: row.city } }, update: {}, create: { name: row.city, districtId: district.id, createdBy: 'System' },
    })
    await prisma.pincode.upsert({
      where: { cityId_pincode: { cityId: city.id, pincode: row.pincode } }, update: {}, create: { pincode: row.pincode, cityId: city.id, createdBy: 'System' },
    })
  }
  console.log('Seeded address data')

  // Branches (the zones used across the CRM)
  for (const name of ['West', 'East', 'South', 'North', 'Central', 'HO', 'Northeast', 'Northwest']) {
    if (!(await prisma.branch.findFirst({ where: { name, deletedAt: null } }))) await prisma.branch.create({ data: { name } })
  }
  console.log('Seeded branches')

  // Roles already used on the User Details form
  for (const name of ['Admin', 'ASM', 'BE', 'BM', 'Distributor', 'RM', 'SR.BE', 'subAdmin', 'superadmin']) {
    if (!(await prisma.role.findFirst({ where: { name, deletedAt: null } }))) await prisma.role.create({ data: { name } })
  }
  console.log('Seeded roles')

  // First login: change this password after signing in.
  const ADMIN = { email: 'admin@fieldforce.com', mobile: '9000000000', password: 'Admin@123' }
  const exists = await prisma.user.findFirst({ where: { OR: [{ email: ADMIN.email }, { mobile: ADMIN.mobile }] } })
  if (exists) {
    console.log(`Admin not created: a user with ${ADMIN.email} / ${ADMIN.mobile} already exists (id ${exists.id})`)
  } else {
    await prisma.user.create({
      data: {
        firstName: 'Super', lastName: 'Admin', email: ADMIN.email, mobile: ADMIN.mobile,
        passwordHash: await bcrypt.hash(ADMIN.password, 10), roles: ['superadmin'],
      },
    })
    console.log(`Seeded admin user: ${ADMIN.email} / ${ADMIN.password}`)
  }
}

main().finally(() => prisma.$disconnect())
