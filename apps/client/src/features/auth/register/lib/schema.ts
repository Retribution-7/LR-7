import { z } from 'zod';
import { passwordRules, required } from '@/shared/lib';

export const registerFormSchema = z
  .object({
    username: required('Логин')
      .min(3, 'Логин: минимум 3 символа')
      .max(30, 'Логин: максимум 30 символов')
      .regex(/^[A-Za-z0-9_.-]+$/, 'Логин: допустимы латинские буквы, цифры, «_», «.», «-»'),
    password: passwordRules('Пароль'),
    confirmPassword: required('Подтверждение пароля'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
