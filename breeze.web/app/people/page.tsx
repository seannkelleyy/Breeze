'use client';
import { Suspense } from 'react';
import { UserRound } from 'lucide-react';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { usePlannerUiState } from '@/features/planning/hooks/usePlannerUiState';

import PeopleCard from '@/features/planning/components/PeopleCard';
import { usePlannerHydration } from '@/features/planning/hooks/usePlannerHydration';

export default function PeoplePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth>
        <PeopleContent />
      </RequireAuth>
    </Suspense>
  );
}

function PeopleContent() {
  // Manage local UI state
  const { collapsedSections } = usePlannerUiState();

  // Load planner data from API on mount and hydrate state
  usePlannerHydration();

  return (
    <PageShell>
      <PageHeader icon={UserRound} title="People" subtitle="Configure your household members" />
      <PeopleCard collapsed={collapsedSections['people']} />
    </PageShell>
  );
}
