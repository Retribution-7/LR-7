import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, toApiError } from '@/shared/api';
import { notifyError } from '@/shared/lib';
import { Button, FormField, Input } from '@/shared/ui';
import { forgotPasswordFormSchema, type ForgotPasswordFormValues } from '../lib/schema';

/** Запрос ссылки для восстановления пароля. */
export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({ resolver: zodResolver(forgotPasswordFormSchema) });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await api.post('/auth/forgot-password', { username: v.username.trim() });
      setSent(true);
    } catch (e) {
      notifyError('Не удалось отправить запрос', toApiError(e).message);
    }
  });

  if (sent) {
    return (
      <div className="space-y-4">
        <p className="text-sm">
          Если указанный логин зарегистрирован, ссылка для восстановления отправлена.
        </p>
        <p className="text-sm text-muted-foreground">Ссылка выводится в консоль сервера.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField label="Логин" htmlFor="username" error={errors.username?.message}>
        <Input id="username" autoComplete="username" aria-invalid={!!errors.username} {...register('username')} />
      </FormField>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Отправка…' : 'Восстановить пароль'}
      </Button>
    </form>
  );
}
