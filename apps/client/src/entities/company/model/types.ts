export interface Company {
  id: number;
  name: string;
  address: string;
  phone: string;
  photo: string | null;
  _count?: { works: number };
}
