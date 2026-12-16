'use client';

import { AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

type AccountLoadErrorProps = {
  message: string;
  onRetry: () => void;
};

/**
 * Shown when the signed-in user's account cannot be loaded or provisioned.
 * Without this, the auth gate would render an endless spinner.
 */
export function AccountLoadError({ message, onRetry }: AccountLoadErrorProps) {
  return (
    <div className="flex items-center justify-center px-4 py-12">
      <div role="alert" className="flex max-w-md flex-col items-center gap-3 text-center">
        <AlertCircle className="text-destructive h-8 w-8" />
        <h2 className="text-lg font-semibold">We couldn&apos;t load your account</h2>
        <p className="text-muted-foreground text-sm">{message}</p>
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </div>
  );
}
