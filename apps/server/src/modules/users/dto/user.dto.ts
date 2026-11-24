import { z } from 'zod';
import { qInt } from '../../../common/validation/query-fields';

export const userRoleSchema = z.object({
  role: z.enum(['admin', 'user'], {
    errorMap: () => ({ message: 'Роль: допустимо admin или user' }),
  }),
});
export type UpdateUserRoleDto = z.infer<typeof userRoleSchema>;

export const userListQuerySchema = z.object({
  page: qInt('page', 1, 1_000_000).transform((v) => v ?? 1),
  limit: qInt('limit', 1, 100).transform((v) => v ?? 10),
});
export type UserListQuery = z.infer<typeof userListQuerySchema>;
