import { createLookupStore } from '../../../shared/model';
import type { Employee } from './types';

export const useEmployeeOptions = createLookupStore<Employee>('employees', 'fullName');
