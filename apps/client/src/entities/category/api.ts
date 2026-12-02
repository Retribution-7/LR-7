import { api, fetchAll, toListQuery, unwrap } from '../../shared/api';
import type { ListParams, Paged } from '../../shared/types';
import type { Category, CategoryDto } from './model/types';

export const listCategories = (params: ListParams) =>
  unwrap(api.get<Paged<Category>>('/categories', { params: toListQuery(params) }));

export const getCategory = (id: number) => unwrap(api.get<Category>(`/categories/${id}`));

export const createCategory = (dto: CategoryDto) => unwrap(api.post<Category>('/categories', dto));

export const updateCategory = (id: number, dto: Partial<CategoryDto>) =>
  unwrap(api.put<Category>(`/categories/${id}`, dto));

export const deleteCategory = (id: number) =>
  unwrap(api.delete<{ message: string; id: number }>(`/categories/${id}`));

export const getCategoryOptions = () => fetchAll<Category>('categories', { sortBy: 'name' });
