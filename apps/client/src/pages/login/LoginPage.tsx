import { Navigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/entities/user';
import { LoginForm } from '@/features/auth/login';

export default function LoginPage() {
  const user = useAuthStore((s) => s.user);
  if (user) return <Navigate to="/employees" replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Вход в систему</h1>
        <p className="mb-4 text-sm text-muted-foreground">Учёт работ сотрудников аудиторской фирмы</p>
        <LoginForm />
        <div className="mt-4 flex flex-col gap-1 text-sm">
          <Link to="/forgot-password" className="text-primary hover:underline">
            Забыли пароль?
          </Link>
          <Link to="/register" className="text-primary hover:underline">
            Нет учётной записи? Регистрация
          </Link>
        </div>
      </div>
    </div>
  );
}
