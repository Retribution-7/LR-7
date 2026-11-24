import { createLookupStore } from '../../../shared/model';
import type { Company } from './types';

/** Справочник предприятий для селектов и фильтров. */
export const useCompanyOptions = createLookupStore<Company>('companies', 'name');
