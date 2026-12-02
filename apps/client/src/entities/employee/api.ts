import { api, fetchAll, toListQuery, unwrap } from '../../shared/api';
import type { ListParams, Paged } from '../../shared/types';
import type { Employee } from './model/types';

export const listEmployees = (params: ListParams) =>
  unwrap(api.get<Paged<Employee>>('/employees', { params: toListQuery(params) }));

export const getEmployee = (id: number) => unwrap(api.get<Employee>(`/employees/${id}`));

export const createEmployee = (payload: FormData) =>
  unwrap(api.post<Employee>('/employees', payload));

export const updateEmployee = (id: number, payload: FormData) =>
  unwrap(api.put<Employee>(`/employees/${id}`, payload));

export const deleteEmployee = (id: number) =>
  unwrap(api.delete<{ message: string; id: number }>(`/employees/${id}`));

export const getEmployeeOptions = () => fetchAll<Employee>('employees', { sortBy: 'fullName' });
