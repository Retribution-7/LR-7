import { z } from 'zod';
import { ageOn, dateField, intId, MIN_AGE, phoneField, photoField } from '../../../common/validation/fields';
import { qDate, qInt, qOrder, qSortBy, qString } from '../../../common/validation/query-fields';

const removePhotoField = z.unknown().optional();

export const employeeCreateSchema = z.object({
  fullName: z
    .string({ error: (iss) => (iss.input === undefined ? 'Ф.И.О.: обязательное поле' : undefined) })
    .trim()
    .min(5, 'Ф.И.О.: минимум 5 символов')
    .max(150, 'Ф.И.О.: максимум 150 символов')
    .regex(/^[\p{L}][\p{L}\s.'-]*$/u, 'Ф.И.О.: допустимы только буквы, пробелы, точка, дефис'),
  passportNumber: z
    .string({ error: (iss) => (iss.input === undefined ? 'Номер паспорта: обязательное поле' : undefined) })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}\d{7}$/, 'Номер паспорта: 2 латинские буквы и 7 цифр (например, MP1234567)'),
  birthDate: dateField('Дата рождения')
    .refine((d) => d.getTime() <= Date.now(), 'Дата рождения: не может быть в будущем')
    .refine((d) => ageOn(d) >= MIN_AGE, `Дата рождения: сотруднику должно быть не менее ${MIN_AGE} лет`)
    .refine((d) => ageOn(d) <= 100, 'Дата рождения: некорректный возраст'),
  workPhone: phoneField('Рабочий телефон'),
  categoryId: intId('Категория'),
  photo: photoField,
  removePhoto: removePhotoField,
});
export type CreateEmployeeDto = z.infer<typeof employeeCreateSchema>;

export const employeeUpdateSchema = employeeCreateSchema.partial();
export type UpdateEmployeeDto = z.infer<typeof employeeUpdateSchema>;

export const employeeQuerySchema = z.object({
  page: qInt('page', 1, 1_000_000).transform((v) => v ?? 1),
  limit: qInt('limit', 1, 100).transform((v) => v ?? 10),
  sortBy: qSortBy(['id', 'fullName', 'birthDate', 'passportNumber', 'category.name', 'category.hourlyRate'], 'id'),
  order: qOrder('asc'),
  categoryId: qInt('categoryId', Number.MIN_SAFE_INTEGER),
  birthFrom: qDate('birthFrom'),
  birthTo: qDate('birthTo'),
  search: qString(),
});
export type EmployeeQuery = z.infer<typeof employeeQuerySchema>;
