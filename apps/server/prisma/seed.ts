import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { PrismaService } from '../src/database/prisma.service';
import { seedUsers } from './seed-users';

interface SeedData {
  categories: { name: string; hourlyRate: number }[];
  companies: { name: string; address: string; phone: string }[];
  employees: { fullName: string; passportNumber: string; birthDate: string; workPhone: string; categoryName: string }[];
  works: { employeePassport: string; companyName: string; workDate: string; hoursWorked: number }[];
}

async function main() {
  const prisma = new PrismaService(process.env.DATABASE_URL ?? '');
  try {
    const data: SeedData = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed-data.json'), 'utf-8'));

    await prisma.$transaction(async (tx) => {
      // Пользователи и роли не удаляются: пересев демо-данных не должен
      // уничтожать существующие учётные записи.
      await tx.$executeRawUnsafe('TRUNCATE TABLE "works", "employees", "companies", "categories" RESTART IDENTITY CASCADE');

      const categoryIds = new Map<string, number>();
      for (const c of data.categories) {
        categoryIds.set(c.name, (await tx.category.create({ data: c })).id);
      }

      const companyIds = new Map<string, number>();
      for (const c of data.companies) {
        companyIds.set(c.name, (await tx.company.create({ data: c })).id);
      }

      const employeeIds = new Map<string, number>();
      for (const { categoryName, ...e } of data.employees) {
        const created = await tx.employee.create({
          data: { ...e, birthDate: new Date(e.birthDate), categoryId: categoryIds.get(categoryName)! },
        });
        employeeIds.set(e.passportNumber, created.id);
      }

      for (const w of data.works) {
        await tx.work.create({
          data: {
            employeeId: employeeIds.get(w.employeePassport)!,
            companyId: companyIds.get(w.companyName)!,
            workDate: new Date(w.workDate),
            hoursWorked: w.hoursWorked,
          },
        });
      }

      await seedUsers(tx);
    });

    console.log(
      `Готово: категорий ${data.categories.length}, предприятий ${data.companies.length}, ` +
        `сотрудников ${data.employees.length}, работ ${data.works.length}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
