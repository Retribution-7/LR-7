import { Injectable } from '@nestjs/common';
import { HttpError } from '../../common/exceptions/http-error';
import type { AuthUser } from '../../common/interfaces/auth-user';
import { toPublicUser, type PublicUser } from '../../common/utils/users';
import { PrismaService } from '../../database/prisma.service';
import type { UpdateUserRoleDto, UserListQuery } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: UserListQuery): Promise<{ data: PublicUser[]; total: number; page: number; limit: number; pages: number }> {
    const { page, limit } = query;
    const skip = (page - 1) * limit;
    const [total, data] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.findMany({ orderBy: { id: 'asc' }, skip, take: limit, include: { role: true } }),
    ]);
    return { data: data.map(toPublicUser), total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async updateRole(id: number, dto: UpdateUserRoleDto, actor: AuthUser): Promise<PublicUser> {
    if (actor.id === id) throw new HttpError(400, 'Нельзя изменить собственную роль');

    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, `Пользователь с id=${id} не найден`);

    const updated = await this.prisma.user.update({
      where: { id },
      data: { role: { connect: { name: dto.role } } },
      include: { role: true },
    });
    return toPublicUser(updated);
  }

  async remove(id: number, actor: AuthUser): Promise<{ message: string; id: number }> {
    if (actor.id === id) throw new HttpError(400, 'Нельзя удалить собственную учётную запись');

    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, `Пользователь с id=${id} не найден`);

    await this.prisma.user.delete({ where: { id } });
    return { message: 'Пользователь удалён', id };
  }
}
