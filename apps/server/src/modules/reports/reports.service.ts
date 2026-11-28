import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { PayrollQuery } from './dto/report.dto';

// Округление до копеек; +1e-7 компенсирует двоичное представление
// (1.005 * 100 = 100.4999…), сохраняя банковское округление вверх.
const r2 = (n: number) => Math.round(n * 100 + 1e-7) / 100;

export interface PayrollRow {
  workId: number;
  employee: string;
  category: string;
  hourlyRate: number;
  workDate: string;
  hoursWorked: number;
  accrued: number;
}

export interface PayrollCompanyGroup {
  company: { id: number; name: string };
  rows: PayrollRow[];
  totalHours: number;
  totalAccrued: number;
}

export interface PayrollReport {
  year: number | null;
  month: number | null;
  companies: PayrollCompanyGroup[];
  totalHours: number;
  totalAccrued: number;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async payroll(query: PayrollQuery): Promise<PayrollReport> {
    const { year, month, companyId } = query;

    const where: Prisma.WorkWhereInput = {};
    if (companyId) where.companyId = companyId;
    if (year && month) {
      where.workDate = { gte: new Date(Date.UTC(year, month - 1, 1)), lt: new Date(Date.UTC(year, month, 1)) };
    } else if (year) {
      where.workDate = { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) };
    }

    const works = await this.prisma.work.findMany({
      where,
      include: { company: true, employee: { include: { category: true } } },
      orderBy: [{ company: { name: 'asc' } }, { workDate: 'asc' }, { id: 'asc' }],
    });

    const groups = new Map<number, PayrollCompanyGroup>();
    let totalHours = 0;
    let totalAccrued = 0;

    for (const w of works) {
      const hours = Number(w.hoursWorked);
      const rate = Number(w.employee.category.hourlyRate);
      const accrued = r2(hours * rate);

      let g = groups.get(w.companyId);
      if (!g) {
        g = { company: { id: w.company.id, name: w.company.name }, rows: [], totalHours: 0, totalAccrued: 0 };
        groups.set(w.companyId, g);
      }
      g.rows.push({
        workId: w.id,
        employee: w.employee.fullName,
        category: w.employee.category.name,
        hourlyRate: rate,
        workDate: w.workDate.toISOString().slice(0, 10),
        hoursWorked: hours,
        accrued,
      });
      g.totalHours += hours;
      g.totalAccrued += accrued;
      totalHours += hours;
      totalAccrued += accrued;
    }

    return {
      year: year ?? null,
      month: month ?? null,
      companies: [...groups.values()].map((g) => ({ ...g, totalHours: r2(g.totalHours), totalAccrued: r2(g.totalAccrued) })),
      totalHours: r2(totalHours),
      totalAccrued: r2(totalAccrued),
    };
  }
}
