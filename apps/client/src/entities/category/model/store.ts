import { createListStore } from '../../../shared/model';
import { useCategoryOptions } from './options';
import type { Category } from './types';

/** Список категорий: загрузка, фильтры, поиск, сортировка, CRUD. */
export const useCategoriesStore = createListStore<Category>(
  'categories',
  { sortBy: 'id' },
  { saved: 'Категория сохранена', deleted: 'Категория удалена' },
  { onChanged: () => void useCategoryOptions.getState().reload() },
);
