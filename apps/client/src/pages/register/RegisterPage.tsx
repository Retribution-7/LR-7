import { Navigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/entities/user';
import { RegisterForm } from '@/features/auth/register';

export default function RegisterPage() {
  const user = useAuthStore((s) => s.user);
  if (user) return <Navigate to="/employees" replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Регистрация</h1>
        <p className="mb-4 text-sm text-muted-foreground">Создание учётной записи пользователя</p>
        <RegisterForm />
        <div className="mt-4 text-sm">
          <Link to="/login" className="text-primary hover:underline">
            Уже есть учётная запись? Войти
          </Link>
        </div>
      </div>
    </div>
  );
}
