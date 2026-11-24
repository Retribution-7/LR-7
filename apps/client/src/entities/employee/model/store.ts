import { createListStore } from '../../../shared/model';
import { useEmployeeOptions } from './options';
import type { Employee } from './types';

/** Список сотрудников: загрузка, фильтры, поиск, сортировка, CRUD. */
export const useEmployeesStore = createListStore<Employee>(
  'employees',
  { sortBy: 'fullName' },
  { saved: 'Сотрудник сохранён', deleted: 'Сотрудник удалён' },
  { onChanged: () => void useEmployeeOptions.getState().reload() },
);
