export interface Category {
  id: number;
  name: string;
  hourlyRate: number;
  _count?: { employees: number };
}
