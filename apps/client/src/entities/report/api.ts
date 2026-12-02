import { api, unwrap } from '../../shared/api';
import type { PayrollReport } from './model/types';

export const getPayroll = (params: { year: string; month?: string; companyId?: string }) =>
  unwrap(api.get<PayrollReport>('/reports/payroll', { params }));
