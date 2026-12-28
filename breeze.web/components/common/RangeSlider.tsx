'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface RangeSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Formatted value shown to the right of the track. */
  valueLabel: ReactNode;
  /** Use the destructive accent for negative/risk adjustments. */
  tone?: 'primary' | 'destructive';
  valueClassName?: string;
  className?: string;
}

/** Shared labeled range input row for chart/card controls. */
export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  valueLabel,
  tone = 'primary',
  valueClassName,
  className,
}: RangeSliderProps) {
  const id = useId();

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <label htmlFor={id} className="text-muted-foreground text-xs">
        {label}:
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={typeof valueLabel === 'string' ? valueLabel : undefined}
        className={cn(
          'h-1.5 flex-1 cursor-pointer',
          tone === 'destructive' ? 'accent-destructive' : 'accent-primary',
        )}
      />
      <span
        className={cn(
          'w-20 shrink-0 text-right text-xs font-medium tabular-nums',
          tone === 'destructive' && 'text-destructive',
          valueClassName,
        )}
      >
        {valueLabel}
      </span>
    </div>
  );
}
