import { Link } from 'react-router-dom';
import { ForgotPasswordForm } from '@/features/auth/forgot-password';

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold">Восстановление пароля</h1>
        <p className="mb-4 text-sm text-muted-foreground">Укажите логин учётной записи</p>
        <ForgotPasswordForm />
        <div className="mt-4 text-sm">
          <Link to="/login" className="text-primary hover:underline">
            Вернуться ко входу
          </Link>
        </div>
      </div>
    </div>
  );
}
