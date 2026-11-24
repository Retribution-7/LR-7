import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import type { ApiError } from '@/shared/api';
import { applyServerErrors } from '@/shared/lib';
import { Button, FormField, Input } from '@/shared/ui';
import { useAuthStore } from '@/entities/user';
import { loginFormSchema, type LoginFormValues } from '../lib/schema';

export function LoginForm() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginFormSchema) });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await login(v.username.trim(), v.password);
      navigate('/employees', { replace: true });
    } catch (e) {
      const err = e as ApiError;
      if (!applyServerErrors(err, setError, ['username', 'password'])) setFormError(err.message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormField label="Логин" htmlFor="username" error={errors.username?.message}>
        <Input id="username" autoComplete="username" aria-invalid={!!errors.username} {...register('username')} />
      </FormField>
      <FormField label="Пароль" htmlFor="password" error={errors.password?.message}>
        <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register('password')} />
      </FormField>
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Вход…' : 'Войти'}
      </Button>
    </form>
  );
}
