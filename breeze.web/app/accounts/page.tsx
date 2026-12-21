'use client';
import { Suspense, useEffect, useRef } from 'react';
import { Users } from 'lucide-react';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { usePlannerUiState } from '@/features/planning/hooks/usePlannerUiState';
import { usePlaidConnections, useSyncPlaidConnection } from '@/features/connections/hooks/usePlaid';

import { usePlannerHydration } from '@/features/planning/hooks/usePlannerHydration';
import AccountsCard from '@/features/planning/components/AccountsCard';

export default function AccountsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth>
        <AccountsContent />
      </RequireAuth>
    </Suspense>
  );
}

function AccountsContent() {
  const { userId } = useCurrentUser();
  const { data: connections } = usePlaidConnections(userId);
  const { mutate: syncConnection } = useSyncPlaidConnection();
  const hasSyncedRef = useRef(false);

  // Auto-sync Plaid connections on page load (once per session)
  useEffect(() => {
    if (!connections || connections.length === 0 || hasSyncedRef.current) return;
    hasSyncedRef.current = true;
    for (const conn of connections) {
      syncConnection(conn.id);
    }
  }, [connections, syncConnection]);

  // Manage local UI state
  const { collapsedSections } = usePlannerUiState();

  // Load planner data from API on mount and hydrate state
  usePlannerHydration();

  return (
    <PageShell>
      <PageHeader
        icon={Users}
        title="Accounts"
        subtitle="Configure your household's assets and liabilities"
      />
      <AccountsCard collapsed={collapsedSections['accounts']} />
    </PageShell>
  );
}
