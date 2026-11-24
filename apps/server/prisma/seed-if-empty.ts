import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { PrismaService } from '../src/database/prisma.service';

async function main() {
  const prisma = new PrismaService(process.env.DATABASE_URL ?? '');
  try {
    const [categories, works] = await Promise.all([prisma.category.count(), prisma.work.count()]);
    if (categories > 0 || works > 0) {
      console.log(`БД уже заполнена (категорий ${categories}, работ ${works}) — сид пропущен`);
      return;
    }
    console.log('БД пуста — заполняю из prisma/seed-data.json…');
    const r = spawnSync('tsx', ['prisma/seed.ts'], { stdio: 'inherit', shell: true });
    if (r.status !== 0) process.exit(r.status ?? 1);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
