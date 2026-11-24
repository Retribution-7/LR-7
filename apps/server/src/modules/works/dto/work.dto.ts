import { z } from 'zod';
import { dateField, intId, MAX_HOURS_PER_DAY } from '../../../common/validation/fields';
import { qDate, qInt, qNumber, qOrder, qSortBy, qString } from '../../../common/validation/query-fields';

export const workCreateSchema = z.object({
  employeeId: intId('Сотрудник'),
  companyId: intId('Предприятие'),
  workDate: dateField('Дата работы').refine(
    (d) => d.getTime() <= Date.now(),
    'Дата работы: не может быть в будущем',
  ),
  hoursWorked: z.coerce
    .number({ invalid_type_error: 'Часы: ожидается число' })
    .positive('Часы: должно быть больше 0')
    .max(MAX_HOURS_PER_DAY, `Часы: не более ${MAX_HOURS_PER_DAY} за одну работу`)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Часы: не более 2 знаков после запятой'),
});
export type CreateWorkDto = z.infer<typeof workCreateSchema>;

export const workUpdateSchema = workCreateSchema.partial();
export type UpdateWorkDto = z.infer<typeof workUpdateSchema>;

export const workQuerySchema = z.object({
  page: qInt('page', 1, 1_000_000).transform((v) => v ?? 1),
  limit: qInt('limit', 1, 100).transform((v) => v ?? 10),
  sortBy: qSortBy(['id', 'workDate', 'hoursWorked', 'employee.fullName', 'company.name'], 'id'),
  order: qOrder('asc'),
  employeeId: qInt('employeeId', Number.MIN_SAFE_INTEGER),
  companyId: qInt('companyId', Number.MIN_SAFE_INTEGER),
  dateFrom: qDate('dateFrom'),
  dateTo: qDate('dateTo'),
  hoursMin: qNumber('hoursMin'),
  hoursMax: qNumber('hoursMax'),
  search: qString(),
});
export type WorkQuery = z.infer<typeof workQuerySchema>;
