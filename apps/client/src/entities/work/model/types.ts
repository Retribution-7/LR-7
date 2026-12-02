import type { Company } from '../../company';
import type { Employee } from '../../employee';

export interface Work {
  id: number;
  employeeId: number;
  companyId: number;
  workDate: string;
  hoursWorked: number;
  employee?: Pick<Employee, 'id' | 'fullName'> & Partial<Employee>;
  company?: Pick<Company, 'id' | 'name'> & Partial<Company>;
}

export interface WorkDto {
  employeeId: number;
  companyId: number;
  workDate: string;
  hoursWorked: number;
}
