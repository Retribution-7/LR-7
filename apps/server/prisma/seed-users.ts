import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../src/database/prisma.service';

const USERS = [
  { username: 'admin', password: 'Admin123', role: 'admin' },
  { username: 'user', password: 'User1234', role: 'user' },
];

export async function seedUsers(prisma: Pick<PrismaService, 'role' | 'user'>): Promise<void> {
  for (const roleName of ['admin', 'user']) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName },
    });
  }
  for (const u of USERS) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: { role: { connect: { name: u.role } } },
      create: {
        username: u.username,
        passwordHash: await bcrypt.hash(u.password, 10),
        role: { connect: { name: u.role } },
      },
    });
  }
  console.log('Пользователи: admin (admin), user (user)');
}

if (require.main === module) {
  const prisma = new PrismaService(process.env.DATABASE_URL ?? '');
  seedUsers(prisma)
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
