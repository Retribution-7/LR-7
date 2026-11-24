import { z } from 'zod';
import { passwordRules, required } from '@/shared/lib';

export const changePasswordFormSchema = z
  .object({
    oldPassword: required('Текущий пароль'),
    newPassword: passwordRules('Новый пароль'),
    confirmPassword: required('Подтверждение пароля'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  })
  .refine((v) => v.newPassword !== v.oldPassword, {
    message: 'Новый пароль должен отличаться от текущего',
    path: ['newPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
