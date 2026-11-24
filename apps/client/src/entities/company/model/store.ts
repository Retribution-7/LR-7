import { createListStore } from '../../../shared/model';
import { useCompanyOptions } from './options';
import type { Company } from './types';

export const useCompaniesStore = createListStore<Company>(
  'companies',
  { sortBy: 'name' },
  { saved: 'Предприятие сохранено', deleted: 'Предприятие удалено' },
  { onChanged: () => void useCompanyOptions.getState().reload() },
);
