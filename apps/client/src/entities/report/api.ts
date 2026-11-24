import { api } from '../../shared/api';
import type { PayrollReport } from './model/types';

/** Ведомость начислений за период. */
export async function getPayroll(params: { year: string; month?: string; companyId?: string }): Promise<PayrollReport> {
  const { data } = await api.get<PayrollReport>('/reports/payroll', { params });
  return data;
}
