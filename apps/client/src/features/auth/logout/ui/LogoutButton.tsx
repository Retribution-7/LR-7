import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/entities/user';

/** Выход из системы (кнопка в боковом меню). */
export function LogoutButton({ onNavigate }: { onNavigate?: () => void }) {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  return (
    <button
      onClick={() => {
        logout();
        navigate('/login', { replace: true });
        onNavigate?.();
      }}
      className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-white/10"
    >
      <LogOut className="h-4 w-4" />
      Выйти
    </button>
  );
}
