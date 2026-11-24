import { z } from 'zod';
import { required } from '@/shared/lib';

export const forgotPasswordFormSchema = z.object({
  username: required('Логин'),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
