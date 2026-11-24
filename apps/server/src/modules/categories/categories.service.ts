import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { HttpError } from '../../common/exceptions/http-error';
import { nest, setCond } from '../../common/utils/query';
import { PrismaService } from '../../database/prisma.service';
import type { CategoryQuery, CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

const LABEL = 'Категория';
const INCLUDE = { _count: { select: { employees: true } } } as const;

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: CategoryQuery) {
    const { page, limit, sortBy, order, search, rateMin, rateMax } = query;

    const where: Record<string, unknown> = {};
    if (rateMin !== undefined) setCond(where, 'hourlyRate', { gte: rateMin });
    if (rateMax !== undefined) setCond(where, 'hourlyRate', { lte: rateMax });
    if (search) where.OR = [nest('name', { contains: search, mode: 'insensitive' })];

    const orderBy = [nest(sortBy, order), ...(sortBy !== 'id' ? [{ id: 'asc' as const }] : [])];
    const skip = (page - 1) * limit;

    const [total, data] = await Promise.all([
      this.prisma.category.count({ where: where as Prisma.CategoryWhereInput }),
      this.prisma.category.findMany({
        where: where as Prisma.CategoryWhereInput,
        orderBy: orderBy as Prisma.CategoryOrderByWithRelationInput[],
        skip,
        take: limit,
        include: INCLUDE,
      }),
    ]);

    return { data, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  private async findOrFail(id: number) {
    const item = await this.prisma.category.findUnique({ where: { id }, include: INCLUDE });
    if (!item) throw new HttpError(404, `${LABEL} с id=${id} не найден(а)`);
    return item;
  }

  getOne(id: number) {
    return this.findOrFail(id);
  }

  async exists(id: number) {
    return { id, exists: (await this.prisma.category.count({ where: { id } })) > 0 };
  }

  create(dto: CreateCategoryDto) {
    return this.prisma.category.create({ data: dto, include: INCLUDE });
  }

  async update(id: number, dto: UpdateCategoryDto) {
    await this.findOrFail(id);
    return this.prisma.category.update({ where: { id }, data: dto, include: INCLUDE });
  }

  async remove(id: number) {
    await this.findOrFail(id);
    try {
      await this.prisma.category.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
        throw new HttpError(409, 'Невозможно удалить категорию: у неё есть сотрудники');
      }
      throw e;
    }
    return { message: `${LABEL} удалён(а)`, id };
  }
}
