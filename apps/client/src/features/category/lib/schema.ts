import { z } from 'zod';
import { required, toNumber } from '@/shared/lib';

export const categoryFormSchema = z.object({
  name: required('Название').min(2, 'Название: минимум 2 символа').max(50, 'Название: максимум 50 символов'),
  hourlyRate: required('Ставка')
    .refine((v) => !Number.isNaN(toNumber(v)), 'Ставка: введите число')
    .refine((v) => toNumber(v) > 0, 'Ставка: должна быть больше 0')
    .refine((v) => toNumber(v) <= 1_000_000, 'Ставка: слишком большое значение')
    .refine((v) => Math.abs(toNumber(v) * 100 - Math.round(toNumber(v) * 100)) < 1e-6, 'Ставка: не более 2 знаков после запятой'),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
