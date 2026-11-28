import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, toApiError } from '@/shared/api';
import { applyServerErrors, notifyError, notifySuccess } from '@/shared/lib';
import { Button, FormField, Input } from '@/shared/ui';
import { resetPasswordFormSchema, type ResetPasswordFormValues } from '../lib/schema';

export function ResetPasswordForm() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [tokenError, setTokenError] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({ resolver: zodResolver(resetPasswordFormSchema) });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await api.post('/auth/reset-password', { token, newPassword: v.newPassword });
      notifySuccess('Пароль восстановлен', 'Войдите с новым паролем');
      navigate('/login', { replace: true });
    } catch (e) {
      const err = toApiError(e);
      if (err.status === 400 && err.details?.some((d) => d.path === 'token')) {
        setTokenError(true);
        return;
      }
      if (!applyServerErrors(err, setError, ['newPassword', 'confirmPassword'])) {
        // Ошибка, не относящаяся к полям и токену (сеть, 500…), — показываем её,
        // не объявляя ссылку недействительной.
        notifyError('Не удалось восстановить пароль', err.message);
      }
    }
  });

  if (!token || tokenError) {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-sm text-destructive">
          Ссылка недействительна или истекла
        </p>
        <Link to="/forgot-password" className="text-sm text-primary hover:underline">
          Запросить новую ссылку
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField label="Новый пароль" htmlFor="newPassword" error={errors.newPassword?.message}>
        <Input id="newPassword" type="password" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...register('newPassword')} />
      </FormField>
      <FormField label="Подтверждение пароля" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
        <Input id="confirmPassword" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
      </FormField>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Сохранение…' : 'Сохранить пароль'}
      </Button>
    </form>
  );
}
