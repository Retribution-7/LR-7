import { z } from 'zod';
import { phoneField, photoField } from '../../../common/validation/fields';
import { qInt, qOrder, qSortBy, qString } from '../../../common/validation/query-fields';

const removePhotoField = z.unknown().optional();

export const companyCreateSchema = z.object({
  name: z
    .string({ error: (iss) => (iss.input === undefined ? 'Название: обязательное поле' : undefined) })
    .trim()
    .min(2, 'Название: минимум 2 символа')
    .max(150, 'Название: максимум 150 символов'),
  address: z
    .string({ error: (iss) => (iss.input === undefined ? 'Адрес: обязательное поле' : undefined) })
    .trim()
    .min(5, 'Адрес: минимум 5 символов')
    .max(255, 'Адрес: максимум 255 символов'),
  phone: phoneField('Телефон'),
  photo: photoField,
  removePhoto: removePhotoField,
});
export type CreateCompanyDto = z.infer<typeof companyCreateSchema>;

export const companyUpdateSchema = companyCreateSchema.partial();
export type UpdateCompanyDto = z.infer<typeof companyUpdateSchema>;

export const companyQuerySchema = z.object({
  page: qInt('page', 1, 1_000_000).transform((v) => v ?? 1),
  limit: qInt('limit', 1, 100).transform((v) => v ?? 10),
  sortBy: qSortBy(['id', 'name', 'address'], 'id'),
  order: qOrder('asc'),
  address: qString(),
  search: qString(),
});
export type CompanyQuery = z.infer<typeof companyQuerySchema>;
