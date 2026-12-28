'use client';

import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { usePlaidAutoSync } from '@/features/connections/hooks/usePlaid';

/** Session-level Plaid auto-sync mounted once at the app root. */
export function PlaidAutoSync() {
  const { userId } = useCurrentUser();
  usePlaidAutoSync(userId);
  return null;
}
