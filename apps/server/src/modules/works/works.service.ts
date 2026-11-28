import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { HttpError } from '../../common/exceptions/http-error';
import { ValidationError } from '../../common/exceptions/validation-error';
import { MAX_HOURS_PER_DAY } from '../../common/validation/fields';
import { nest, setCond } from '../../common/utils/query';
import { PrismaService } from '../../database/prisma.service';
import type { CreateWorkDto, UpdateWorkDto, WorkQuery } from './dto/work.dto';

const LABEL = 'Работа';
const INCLUDE = {
  employee: { select: { id: true, fullName: true } },
  company: { select: { id: true, name: true } },
} as const;
const DETAIL_INCLUDE = { employee: { include: { category: true } }, company: true } as const;

@Injectable()
export class WorksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: WorkQuery) {
    const { page, limit, sortBy, order, search, employeeId, companyId, dateFrom, dateTo, hoursMin, hoursMax } = query;

    const where: Record<string, unknown> = {};
    if (employeeId !== undefined) setCond(where, 'employeeId', { equals: employeeId });
    if (companyId !== undefined) setCond(where, 'companyId', { equals: companyId });
    if (dateFrom !== undefined) setCond(where, 'workDate', { gte: dateFrom });
    if (dateTo !== undefined) setCond(where, 'workDate', { lte: dateTo });
    if (hoursMin !== undefined) setCond(where, 'hoursWorked', { gte: hoursMin });
    if (hoursMax !== undefined) setCond(where, 'hoursWorked', { lte: hoursMax });
    if (search) {
      where.OR = [nest('employee.fullName', { contains: search, mode: 'insensitive' }), nest('company.name', { contains: search, mode: 'insensitive' })];
    }

    const orderBy = [nest(sortBy, order), ...(sortBy !== 'id' ? [{ id: 'asc' as const }] : [])];
    const skip = (page - 1) * limit;

    const [total, data] = await Promise.all([
      this.prisma.work.count({ where: where as Prisma.WorkWhereInput }),
      this.prisma.work.findMany({
        where: where as Prisma.WorkWhereInput,
        orderBy: orderBy as Prisma.WorkOrderByWithRelationInput[],
        skip,
        take: limit,
        include: INCLUDE,
      }),
    ]);

    return { data, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  private async findOrFail(id: number) {
    const item = await this.prisma.work.findUnique({ where: { id }, include: DETAIL_INCLUDE });
    if (!item) throw new HttpError(404, `${LABEL} с id=${id} не найден(а)`);
    return item;
  }

  getOne(id: number) {
    return this.findOrFail(id);
  }

  async exists(id: number) {
    return { id, exists: (await this.prisma.work.count({ where: { id } })) > 0 };
  }

  private async lockEmployee(tx: Prisma.TransactionClient, employeeId: number): Promise<void> {
    await tx.$executeRaw`SELECT id FROM employees WHERE id = ${employeeId} FOR UPDATE`;
  }

  private async assertDailyLimit(
    tx: Prisma.TransactionClient,
    employeeId: number,
    workDate: Date,
    hours: number,
    excludeId?: number,
  ): Promise<void> {
    const agg = await tx.work.aggregate({
      _sum: { hoursWorked: true },
      where: { employeeId, workDate, ...(excludeId ? { id: { not: excludeId } } : {}) },
    });
    // Сравнение в целых «сотых часа»: IEEE754 даёт 7.7+7.7+8.6 = 24.000000000000004
    const alreadyCents = Math.round(Number(agg._sum.hoursWorked ?? 0) * 100);
    const hoursCents = Math.round(hours * 100);
    if (alreadyCents + hoursCents > MAX_HOURS_PER_DAY * 100) {
      throw new ValidationError([
        {
          path: 'hoursWorked',
          message: `Сотрудник уже отработал ${alreadyCents / 100} ч. за ${workDate.toISOString().slice(0, 10)}; суммарно за день не более ${MAX_HOURS_PER_DAY} ч.`,
        },
      ]);
    }
  }

  async create(dto: CreateWorkDto) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockEmployee(tx, dto.employeeId);
      await this.assertDailyLimit(tx, dto.employeeId, dto.workDate, dto.hoursWorked);
      return tx.work.create({ data: dto, include: DETAIL_INCLUDE });
    });
  }

  async update(id: number, dto: UpdateWorkDto) {
    return this.prisma.$transaction(async (tx) => {
      // Блокируем строку работы: параллельные изменения одной записи
      // сериализуются, и проверка лимита видит актуальные значения.
      await tx.$executeRaw`SELECT id FROM works WHERE id = ${id} FOR UPDATE`;
      const current = await tx.work.findUnique({ where: { id } });
      if (!current) throw new HttpError(404, `${LABEL} с id=${id} не найден(а)`);
      const employeeId = dto.employeeId ?? current.employeeId;
      await this.lockEmployee(tx, employeeId);
      await this.assertDailyLimit(
        tx,
        employeeId,
        dto.workDate ?? current.workDate,
        dto.hoursWorked ?? Number(current.hoursWorked),
        id,
      );
      return tx.work.update({ where: { id }, data: dto, include: DETAIL_INCLUDE });
    });
  }

  async remove(id: number) {
    await this.findOrFail(id);
    try {
      await this.prisma.work.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
        throw new HttpError(409, 'Невозможно удалить работу');
      }
      throw e;
    }
    return { message: `${LABEL} удалён(а)`, id };
  }
}
