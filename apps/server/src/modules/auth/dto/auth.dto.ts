import { z } from 'zod';
import { passwordField, usernameField } from '../../../common/validation/fields';

export const registerSchema = z.object({ username: usernameField, password: passwordField });
export type RegisterDto = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  username: z
    .string({ error: (iss) => (iss.input === undefined ? 'Логин: обязательное поле' : undefined) })
    .trim()
    .toLowerCase()
    .min(1, 'Логин: обязательное поле'),
  password: z
    .string({ error: (iss) => (iss.input === undefined ? 'Пароль: обязательное поле' : undefined) })
    .min(1, 'Пароль: обязательное поле'),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z
    .string({ error: (iss) => (iss.input === undefined ? 'Refresh-токен: обязательное поле' : undefined) })
    .trim()
    .min(1, 'Refresh-токен: обязательное поле'),
});
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

export const changePasswordSchema = z
  .object({
    oldPassword: z
      .string({ error: (iss) => (iss.input === undefined ? 'Текущий пароль: обязательное поле' : undefined) })
      .min(1, 'Текущий пароль: обязательное поле'),
    newPassword: passwordField,
  })
  .refine((v) => v.newPassword !== v.oldPassword, {
    error: 'Новый пароль должен отличаться от текущего',
    path: ['newPassword'],
  });
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

export const forgotPasswordSchema = z.object({
  username: z
    .string({ error: (iss) => (iss.input === undefined ? 'Логин: обязательное поле' : undefined) })
    .trim()
    .toLowerCase()
    .min(1, 'Логин: обязательное поле'),
});
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z
    .string({ error: (iss) => (iss.input === undefined ? 'Токен: обязательное поле' : undefined) })
    .trim()
    .min(1, 'Токен: обязательное поле'),
  newPassword: passwordField,
});
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
