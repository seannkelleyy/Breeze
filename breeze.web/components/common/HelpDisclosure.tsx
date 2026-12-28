import type { ReactNode } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HelpDisclosureProps {
  /** Summary label shown before opening. Defaults to "How this works". */
  label?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Compact "learn more" disclosure for keeping cards scannable — the summary
 * stays one line and the explanation opens on demand. Uses native <details>
 * so it is keyboard-accessible and needs no state.
 */
export function HelpDisclosure({
  label = 'How this works',
  children,
  className,
}: HelpDisclosureProps) {
  return (
    <details className={cn('group text-muted-foreground text-xs', className)}>
      <summary className="hover:text-foreground focus-visible:ring-ring inline-flex cursor-pointer list-none items-center gap-1 rounded-sm outline-none select-none focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
        <Info className="size-3.5 shrink-0" aria-hidden />
        {label}
        <ChevronDown
          className="size-3 shrink-0 transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="mt-1.5 space-y-1 leading-relaxed">{children}</div>
    </details>
  );
}
