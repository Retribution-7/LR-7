import { Link } from 'react-router-dom';
import { Button } from './button';

/** Блок «запись не найдена» для детальных страниц. */
export function NotFoundBlock({ what, back, to }: { what: string; back: string; to: string }) {
  return (
    <div className="rounded-lg border bg-card p-8 text-center">
      <p className="text-lg font-medium">{what} не найден(а)</p>
      <p className="mt-1 text-sm text-muted-foreground">Возможно, запись была удалена или адрес указан неверно.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to={to}>{back}</Link>
      </Button>
    </div>
  );
}
