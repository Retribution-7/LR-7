import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { HttpError } from '../../common/exceptions/http-error';
import { FilesService } from '../../common/files/files.service';
import { nest, setCond } from '../../common/utils/query';
import { PrismaService } from '../../database/prisma.service';
import type { CreateEmployeeDto, EmployeeQuery, UpdateEmployeeDto } from './dto/employee.dto';

const LABEL = 'Сотрудник';
const INCLUDE = { category: true } as const;
const DETAIL_INCLUDE = { category: true, _count: { select: { works: true } } } as const;

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
  ) {}

  async list(query: EmployeeQuery) {
    const { page, limit, sortBy, order, search, categoryId, birthFrom, birthTo } = query;

    const where: Record<string, unknown> = {};
    if (categoryId !== undefined) setCond(where, 'categoryId', { equals: categoryId });
    if (birthFrom !== undefined) setCond(where, 'birthDate', { gte: birthFrom });
    if (birthTo !== undefined) setCond(where, 'birthDate', { lte: birthTo });
    if (search) {
      where.OR = ['fullName', 'passportNumber', 'workPhone'].map((f) =>
        nest(f, { contains: search, mode: 'insensitive' }),
      );
    }

    const orderBy = [nest(sortBy, order), ...(sortBy !== 'id' ? [{ id: 'asc' as const }] : [])];
    const skip = (page - 1) * limit;

    const [total, data] = await Promise.all([
      this.prisma.employee.count({ where: where as Prisma.EmployeeWhereInput }),
      this.prisma.employee.findMany({
        where: where as Prisma.EmployeeWhereInput,
        orderBy: orderBy as Prisma.EmployeeOrderByWithRelationInput[],
        skip,
        take: limit,
        include: INCLUDE,
      }),
    ]);

    return { data, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  private async findOrFail(id: number) {
    const item = await this.prisma.employee.findUnique({ where: { id }, include: DETAIL_INCLUDE });
    if (!item) throw new HttpError(404, `${LABEL} с id=${id} не найден(а)`);
    return item;
  }

  getOne(id: number) {
    return this.findOrFail(id);
  }

  async exists(id: number) {
    return { id, exists: (await this.prisma.employee.count({ where: { id } })) > 0 };
  }

  /** Путь к фото задаёт только сервер; поля photo/removePhoto из тела запроса игнорируются. */
  async create(dto: CreateEmployeeDto, file?: Express.Multer.File) {
    const { photo: _photo, removePhoto: _removePhoto, ...rest } = dto;
    const data: Prisma.EmployeeUncheckedCreateInput = {
      ...rest,
      ...(file ? { photo: this.files.publicPath(file.filename) } : {}),
    };
    return this.prisma.employee.create({ data, include: DETAIL_INCLUDE });
  }

  async update(id: number, dto: UpdateEmployeeDto, file?: Express.Multer.File) {
    const existing = await this.findOrFail(id);

    const { photo: _photo, removePhoto, ...rest } = dto;
    const data: Prisma.EmployeeUncheckedUpdateInput = { ...rest };
    if (file) data.photo = this.files.publicPath(file.filename);
    else if (String(removePhoto) === 'true') data.photo = null;

    const updated = await this.prisma.employee.update({ where: { id }, data, include: DETAIL_INCLUDE });
    if ('photo' in data) await this.files.removeUploaded(existing.photo); // старое фото больше не нужно
    return updated;
  }

  async remove(id: number) {
    const existing = await this.findOrFail(id);
    try {
      await this.prisma.employee.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
        throw new HttpError(409, 'Невозможно удалить сотрудника: у него есть выполненные работы');
      }
      throw e;
    }
    await this.files.removeUploaded(existing.photo);
    return { message: `${LABEL} удалён(а)`, id };
  }
}
