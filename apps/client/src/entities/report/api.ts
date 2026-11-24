import { api } from '../../shared/api';
import type { PayrollReport } from './model/types';

export async function getPayroll(params: { year: string; month?: string; companyId?: string }): Promise<PayrollReport> {
  const { data } = await api.get<PayrollReport>('/reports/payroll', { params });
  return data;
}
