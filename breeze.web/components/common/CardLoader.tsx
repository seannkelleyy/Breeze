import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CardLoaderProps {
  label?: string;
  className?: string;
}

/** Compact spinner block for loading states inside an existing card or panel. */
export function CardLoader({ label = 'Loading…', className }: CardLoaderProps) {
  return (
    <div
      role="status"
      className={cn(
        'text-muted-foreground flex flex-col items-center justify-center gap-2 py-8 text-sm',
        className,
      )}
    >
      <Loader2 className="size-5 animate-spin" aria-hidden />
      <span>{label}</span>
    </div>
  );
}
