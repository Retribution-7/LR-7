import { z } from 'zod';
import { PHONE_RE, required } from '@/shared/lib';

export const companyFormSchema = z.object({
  name: required('Название').min(2, 'Название: минимум 2 символа').max(150, 'Название: максимум 150 символов'),
  address: required('Адрес').min(5, 'Адрес: минимум 5 символов').max(255, 'Адрес: максимум 255 символов'),
  phone: required('Телефон').regex(PHONE_RE, 'Телефон: цифры, пробелы, «+», «-», скобки (7–20 символов)'),
});

export type CompanyFormValues = z.infer<typeof companyFormSchema>;
