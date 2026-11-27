import { z } from 'zod';
import { qInt, qNumber, qOrder, qSortBy, qString } from '../../../common/validation/query-fields';

export const categoryCreateSchema = z.object({
  name: z
    .string({ error: (iss) => (iss.input === undefined ? 'Название: обязательное поле' : undefined) })
    .trim()
    .min(2, 'Название: минимум 2 символа')
    .max(50, 'Название: максимум 50 символов'),
  hourlyRate: z.coerce
    .number({ error: 'Ставка: ожидается число' })
    .positive('Ставка: должна быть больше 0')
    .max(1_000_000, 'Ставка: слишком большое значение')
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Ставка: не более 2 знаков после запятой'),
});
export type CreateCategoryDto = z.infer<typeof categoryCreateSchema>;

export const categoryUpdateSchema = categoryCreateSchema.partial();
export type UpdateCategoryDto = z.infer<typeof categoryUpdateSchema>;

export const categoryQuerySchema = z.object({
  page: qInt('page', 1, 1_000_000).transform((v) => v ?? 1),
  limit: qInt('limit', 1, 100).transform((v) => v ?? 10),
  sortBy: qSortBy(['id', 'name', 'hourlyRate'], 'id'),
  order: qOrder('asc'),
  rateMin: qNumber('rateMin'),
  rateMax: qNumber('rateMax'),
  search: qString(),
});
export type CategoryQuery = z.infer<typeof categoryQuerySchema>;
