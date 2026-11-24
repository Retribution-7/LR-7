import { createLookupStore } from '../../../shared/model';
import type { Company } from './types';

export const useCompanyOptions = createLookupStore<Company>('companies', 'name');
