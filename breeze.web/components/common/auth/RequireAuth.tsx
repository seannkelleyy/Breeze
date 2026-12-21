'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { AccountLoadError } from '@/components/common/auth/AccountLoadError';
import { PageLoader } from '@/components/common/PageLoader';

type RequireAuthProps = {
  children: ReactNode;
};

// Gate for pages that read or write user data: children only mount once the
// signed-in user is resolved; a signed-out visitor is sent to the homepage
// (the sign-in screen) instead of rendering the page.
export function RequireAuth({ children }: RequireAuthProps) {
  const { isLoaded, isSignedIn, userId, accountError, retryAccountLoad } = useCurrentUser();
  const router = useRouter();

  const ready = isLoaded && isSignedIn && userId !== '';

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.replace('/');
    }
  }, [isLoaded, isSignedIn, router]);

  if (accountError && isSignedIn) {
    return <AccountLoadError message={accountError} onRetry={retryAccountLoad} />;
  }

  if (!ready) {
    return <PageLoader />;
  }

  return <>{children}</>;
}
