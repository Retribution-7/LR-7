import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { PrismaService } from '../src/database/prisma.service';

async function main() {
  const prisma = new PrismaService(process.env.DATABASE_URL ?? '');
  try {
    const [categories, works, users] = await Promise.all([
      prisma.category.count(),
      prisma.work.count(),
      prisma.user.count(),
    ]);
    if (categories > 0 || works > 0 || users > 0) {
      console.log(`БД уже заполнена (категорий ${categories}, работ ${works}, пользователей ${users}) — сид пропущен`);
      return;
    }
    console.log('БД пуста — заполняю из prisma/seed-data.json…');
    const r = spawnSync('tsx', ['prisma/seed.ts'], { stdio: 'inherit', shell: true });
    if (r.status !== 0) {
      // не process.exit(): иначе finally с $disconnect не выполнится
      process.exitCode = r.status ?? 1;
      return;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
