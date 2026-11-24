import { z } from 'zod';
import { isDate, required, toNumber } from '@/shared/lib';

export const workFormSchema = z.object({
  employeeId: required('Сотрудник'),
  companyId: required('Предприятие'),
  workDate: required('Дата работы')
    .refine(isDate, 'Дата работы: некорректная дата')
    .refine((v) => !isDate(v) || new Date(v) <= new Date(), 'Дата работы: не может быть в будущем'),
  hoursWorked: required('Часы')
    .refine((v) => !Number.isNaN(toNumber(v)), 'Часы: введите число')
    .refine((v) => toNumber(v) > 0, 'Часы: должно быть больше 0')
    .refine((v) => toNumber(v) <= 24, 'Часы: не более 24')
    .refine((v) => Math.abs(toNumber(v) * 100 - Math.round(toNumber(v) * 100)) < 1e-6, 'Часы: не более 2 знаков после запятой'),
});

export type WorkFormValues = z.infer<typeof workFormSchema>;
