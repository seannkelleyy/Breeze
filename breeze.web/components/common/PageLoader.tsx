import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PageLoaderProps {
  label?: string;
  className?: string;
}

/** Shared full-route loading state used as the Suspense fallback. */
export function PageLoader({ label = 'Loading…', className }: PageLoaderProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex min-h-[40svh] w-full flex-col items-center justify-center gap-3 py-12',
        className,
      )}
    >
      <Loader2 className="text-muted-foreground size-8 animate-spin" aria-hidden />
      <span className="text-muted-foreground text-sm">{label}</span>
    </div>
  );
}
