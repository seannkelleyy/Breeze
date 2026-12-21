'use client';
import { Target } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { FinancialOrderSection } from '@/features/goals/components/FinancialOrderSection';
import { GoalsList } from '@/features/goals/components/GoalsList';

export default function GoalsPage() {
  return (
    <RequireAuth>
      <GoalsContent />
    </RequireAuth>
  );
}

function GoalsContent() {
  const { footSteps, regularGoals, isLoading, isError } = useGoals();

  return (
    <PageShell>
      <PageHeader
        icon={Target}
        title="Goals"
        subtitle="Plan, prioritize, and track your financial goals"
      />

      {isLoading ? (
        <PageLoader />
      ) : isError ? (
        <ErrorState title="Couldn't load goals" description="Please try again in a moment." />
      ) : (
        <>
          <FinancialOrderSection steps={footSteps} />
          <GoalsList goals={regularGoals} />
        </>
      )}
    </PageShell>
  );
}
