export interface Category {
  id: number;
  name: string;
  hourlyRate: number;
  _count?: { employees: number };
}

export interface CategoryDto {
  name: string;
  hourlyRate: number;
}
