import { api, fetchAll, toListQuery, unwrap } from '../../shared/api';
import type { ListParams, Paged } from '../../shared/types';
import type { Company } from './model/types';

export const listCompanies = (params: ListParams) =>
  unwrap(api.get<Paged<Company>>('/companies', { params: toListQuery(params) }));

export const getCompany = (id: number) => unwrap(api.get<Company>(`/companies/${id}`));

export const createCompany = (payload: FormData) => unwrap(api.post<Company>('/companies', payload));

export const updateCompany = (id: number, payload: FormData) =>
  unwrap(api.put<Company>(`/companies/${id}`, payload));

export const deleteCompany = (id: number) =>
  unwrap(api.delete<{ message: string; id: number }>(`/companies/${id}`));

export const getCompanyOptions = () => fetchAll<Company>('companies', { sortBy: 'name' });
