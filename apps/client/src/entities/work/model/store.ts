import { createListStore } from '../../../shared/model';
import type { Work } from './types';

/** Список работ: загрузка, фильтры, поиск, сортировка, CRUD. */
export const useWorksStore = createListStore<Work>(
  'works',
  { sortBy: 'workDate', order: 'desc' },
  { saved: 'Работа сохранена', deleted: 'Работа удалена' },
);
