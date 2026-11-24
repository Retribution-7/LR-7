import type { Category } from '../../category';

export interface Employee {
  id: number;
  fullName: string;
  passportNumber: string;
  birthDate: string;
  workPhone: string;
  photo: string | null;
  categoryId: number;
  category?: Category;
  _count?: { works: number };
}
