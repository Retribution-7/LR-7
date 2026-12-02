import { useEffect, useState } from 'react';
import { Building2, User } from 'lucide-react';
import { fileUrl } from '@/shared/api';
import { cn } from '@/shared/lib';

interface Props {
  src?: string | null;
  alt: string;
  kind: 'person' | 'company';
  /** Что показывать без загруженного фото: аватар из интернета или иконка. */
  fallback?: 'remote' | 'icon';
  className?: string;
}

export function Photo({ src, alt, kind, fallback = 'remote', className }: Props) {
  const uploaded = fileUrl(src);
  const url = uploaded ?? (fallback === 'remote' ? `https://i.pravatar.cc/300?u=${encodeURIComponent(alt || kind)}` : null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const Icon = kind === 'person' ? User : Building2;

  return url && !failed ? (
    <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} className={cn('rounded-md bg-muted object-cover', className)} />
  ) : (
    <div className={cn('flex items-center justify-center rounded-md bg-muted text-muted-foreground', className)} aria-label="Фото не загружено" role="img">
      <Icon className="h-1/2 w-1/2" />
    </div>
  );
}
