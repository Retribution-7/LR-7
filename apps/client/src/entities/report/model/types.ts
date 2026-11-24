export interface PayrollRow {
  workId: number;
  employee: string;
  category: string;
  hourlyRate: number;
  workDate: string;
  hoursWorked: number;
  accrued: number;
}

export interface PayrollReport {
  year: number | null;
  month: number | null;
  companies: {
    company: { id: number; name: string };
    rows: PayrollRow[];
    totalHours: number;
    totalAccrued: number;
  }[];
  totalHours: number;
  totalAccrued: number;
}
