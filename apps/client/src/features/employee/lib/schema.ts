import { z } from 'zod';
import { ageFrom, isDate, PHONE_RE, required } from '@/shared/lib';

export const employeeFormSchema = z.object({
  fullName: required('Ф.И.О.')
    .min(5, 'Ф.И.О.: минимум 5 символов')
    .max(150, 'Ф.И.О.: максимум 150 символов')
    .regex(/^[\p{L}][\p{L}\s.'-]*$/u, 'Ф.И.О.: допустимы только буквы, пробелы, точка, дефис'),
  passportNumber: required('Номер паспорта').regex(/^[A-Za-z]{2}\d{7}$/, 'Номер паспорта: 2 латинские буквы и 7 цифр (MP1234567)'),
  birthDate: required('Дата рождения')
    .refine(isDate, 'Дата рождения: некорректная дата')
    .refine((v) => !isDate(v) || new Date(v) <= new Date(), 'Дата рождения: не может быть в будущем')
    .refine((v) => !isDate(v) || new Date(v) > new Date() || ageFrom(v) >= 18, 'Сотруднику должно быть не менее 18 лет'),
  workPhone: required('Рабочий телефон').regex(PHONE_RE, 'Телефон: цифры, пробелы, «+», «-», скобки (7–20 символов)'),
  categoryId: required('Категория'),
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;
