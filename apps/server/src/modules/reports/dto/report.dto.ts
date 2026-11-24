import { z } from 'zod';
import { qInt } from '../../../common/validation/query-fields';

export const payrollQuerySchema = z.object({
  year: qInt('year', 1990, 2100),
  month: qInt('month', 1, 12),
  companyId: qInt('companyId'),
});
export type PayrollQuery = z.infer<typeof payrollQuerySchema>;
