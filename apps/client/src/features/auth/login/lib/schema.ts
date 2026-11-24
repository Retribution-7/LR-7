import { z } from 'zod';
import { required } from '@/shared/lib';

export const loginFormSchema = z.object({
  username: required('Логин'),
  password: required('Пароль'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
