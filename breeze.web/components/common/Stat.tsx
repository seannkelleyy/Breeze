import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
  valueClassName?: string;
}

/** A single labeled metric inside a larger card or grid. */
export function Stat({ label, value, hint, className, valueClassName }: StatProps) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{label}</p>
      <p className={cn('text-lg font-semibold tracking-tight', valueClassName)}>{value}</p>
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
}
