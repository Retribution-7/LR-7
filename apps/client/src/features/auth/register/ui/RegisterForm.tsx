import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import type { ApiError } from '@/shared/api';
import { applyServerErrors, notifySuccess } from '@/shared/lib';
import { Button, FormField, Input } from '@/shared/ui';
import { useAuthStore } from '@/entities/user';
import { registerFormSchema, type RegisterFormValues } from '../lib/schema';

export function RegisterForm() {
  const navigate = useNavigate();
  const registerUser = useAuthStore((s) => s.register);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerFormSchema) });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await registerUser(v.username.trim().toLowerCase(), v.password);
      notifySuccess('Регистрация выполнена');
      navigate('/employees', { replace: true });
    } catch (e) {
      const err = e as ApiError;
      if (!applyServerErrors(err, setError, ['username', 'password', 'confirmPassword'])) setFormError(err.message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField label="Логин" htmlFor="username" error={errors.username?.message}>
        <Input id="username" autoComplete="username" aria-invalid={!!errors.username} {...register('username')} />
      </FormField>
      <FormField label="Пароль" htmlFor="password" error={errors.password?.message}>
        <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register('password')} />
      </FormField>
      <FormField label="Подтверждение пароля" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
        <Input id="confirmPassword" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register('confirmPassword')} />
      </FormField>
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Регистрация…' : 'Зарегистрироваться'}
      </Button>
    </form>
  );
}
