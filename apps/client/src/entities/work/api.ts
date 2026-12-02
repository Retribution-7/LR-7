import { api, fetchAll, toListQuery, unwrap } from '../../shared/api';
import type { ListParams, Paged } from '../../shared/types';
import type { Work, WorkDto } from './model/types';

export const listWorks = (params: ListParams) =>
  unwrap(api.get<Paged<Work>>('/works', { params: toListQuery(params) }));

export const getWork = (id: number) => unwrap(api.get<Work>(`/works/${id}`));

export const createWork = (dto: WorkDto) => unwrap(api.post<Work>('/works', dto));

export const updateWork = (id: number, dto: Partial<WorkDto>) => unwrap(api.put<Work>(`/works/${id}`, dto));

export const deleteWork = (id: number) =>
  unwrap(api.delete<{ message: string; id: number }>(`/works/${id}`));

export const listWorksByEmployee = (employeeId: number) =>
  fetchAll<Work>('works', { employeeId, sortBy: 'workDate', order: 'desc' });

export const listWorksByCompany = (companyId: number) =>
  fetchAll<Work>('works', { companyId, sortBy: 'workDate', order: 'desc' });
