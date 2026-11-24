import { z } from 'zod';
import { passwordRules, required } from '@/shared/lib';

export const resetPasswordFormSchema = z
  .object({
    newPassword: passwordRules('Новый пароль'),
    confirmPassword: required('Подтверждение пароля'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
