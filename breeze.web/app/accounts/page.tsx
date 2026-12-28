'use client';
import { Suspense } from 'react';
import { Users } from 'lucide-react';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { usePlannerUiState } from '@/features/planning/hooks/usePlannerUiState';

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
