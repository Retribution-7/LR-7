import { z } from 'zod';
import { qInt } from '../../../common/validation/query-fields';

export const payrollQuerySchema = z
  .object({
    year: qInt('year', 1990, 2100),
    month: qInt('month', 1, 12),
    companyId: qInt('companyId'),
  })
  .refine((q) => q.month === undefined || q.year !== undefined, {
    error: 'Параметр month: требуется также указать year',
    path: ['month'],
  });
export type PayrollQuery = z.infer<typeof payrollQuerySchema>;
