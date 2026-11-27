import { Link } from 'react-router-dom';
import { ResetPasswordForm } from '@/features/auth/reset-password';

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-6 shadow-xs">
        <h1 className="mb-1 text-xl font-semibold">Новый пароль</h1>
        <p className="mb-4 text-sm text-muted-foreground">Задайте новый пароль для учётной записи</p>
        <ResetPasswordForm />
        <div className="mt-4 text-sm">
          <Link to="/login" className="text-primary hover:underline">
            Вернуться ко входу
          </Link>
        </div>
      </div>
    </div>
  );
}
