import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { HttpError } from '../../common/exceptions/http-error';
import { FilesService } from '../../common/files/files.service';
import { nest, setCond } from '../../common/utils/query';
import { PrismaService } from '../../database/prisma.service';
import type { CompanyQuery, CreateCompanyDto, UpdateCompanyDto } from './dto/company.dto';

const LABEL = 'Предприятие';
const INCLUDE = { _count: { select: { works: true } } } as const;

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
  ) {}

  async list(query: CompanyQuery) {
    const { page, limit, sortBy, order, search, address } = query;

    const where: Record<string, unknown> = {};
    if (address !== undefined) setCond(where, 'address', { contains: address, mode: 'insensitive' });
    if (search) {
      where.OR = ['name', 'address', 'phone'].map((f) => nest(f, { contains: search, mode: 'insensitive' }));
    }

    const orderBy = [nest(sortBy, order), ...(sortBy !== 'id' ? [{ id: 'asc' as const }] : [])];
    const skip = (page - 1) * limit;

    const [total, data] = await Promise.all([
      this.prisma.company.count({ where: where as Prisma.CompanyWhereInput }),
      this.prisma.company.findMany({
        where: where as Prisma.CompanyWhereInput,
        orderBy: orderBy as Prisma.CompanyOrderByWithRelationInput[],
        skip,
        take: limit,
        include: INCLUDE,
      }),
    ]);

    return { data, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  private async findOrFail(id: number) {
    const item = await this.prisma.company.findUnique({ where: { id }, include: INCLUDE });
    if (!item) throw new HttpError(404, `${LABEL} с id=${id} не найден(а)`);
    return item;
  }

  getOne(id: number) {
    return this.findOrFail(id);
  }

  async exists(id: number) {
    return { id, exists: (await this.prisma.company.count({ where: { id } })) > 0 };
  }

  /** Путь к фото задаёт только сервер; поля photo/removePhoto из тела запроса игнорируются. */
  async create(dto: CreateCompanyDto, file?: Express.Multer.File) {
    const { photo: _photo, removePhoto: _removePhoto, ...rest } = dto;
    const data: Prisma.CompanyUncheckedCreateInput = {
      ...rest,
      ...(file ? { photo: this.files.publicPath(file.filename) } : {}),
    };
    return this.prisma.company.create({ data, include: INCLUDE });
  }

  async update(id: number, dto: UpdateCompanyDto, file?: Express.Multer.File) {
    const existing = await this.findOrFail(id);

    const { photo: _photo, removePhoto, ...rest } = dto;
    const data: Prisma.CompanyUncheckedUpdateInput = { ...rest };
    if (file) data.photo = this.files.publicPath(file.filename);
    else if (String(removePhoto) === 'true') data.photo = null;

    const updated = await this.prisma.company.update({ where: { id }, data, include: INCLUDE });
    if ('photo' in data) await this.files.removeUploaded(existing.photo);
    return updated;
  }

  async remove(id: number) {
    const existing = await this.findOrFail(id);
    try {
      await this.prisma.company.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
        throw new HttpError(409, 'Невозможно удалить предприятие: по нему есть выполненные работы');
      }
      throw e;
    }
    await this.files.removeUploaded(existing.photo);
    return { message: `${LABEL} удалён(а)`, id };
  }
}
