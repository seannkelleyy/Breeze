import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * Standard page container. Centers a single content column, clears the fixed
 * desktop nav and mobile top bar (`pt-24`), and leaves room for the mobile
 * bottom tab bar (`pb-24`, collapsed to `pb-12` at `sm` and up).
 *
 * Every route page wraps its content in `PageShell` so width, gutters, and
 * vertical rhythm stay identical across the app.
 */
export function PageShell({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-24 pb-24 sm:px-6 sm:pb-12 lg:px-8',
        className,
      )}
      {...props}
    />
  );
}
