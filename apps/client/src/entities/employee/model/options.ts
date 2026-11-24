import { createLookupStore } from '../../../shared/model';
import type { Employee } from './types';

/** Справочник сотрудников для селектов и фильтров. */
export const useEmployeeOptions = createLookupStore<Employee>('employees', 'fullName');
