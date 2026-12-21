'use client';

import { Suspense } from 'react';
import { KeyRound } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { StatCard } from '@/components/common/StatCard';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { AccessTimelineCard } from '@/features/retirement-access/components/AccessTimelineCard';
import { HsaLadderCard } from '@/features/retirement-access/components/HsaLadderCard';
import { ReimbursementsCard } from '@/features/retirement-access/components/ReimbursementsCard';
import { RothConversionsCard } from '@/features/retirement-access/components/RothConversionsCard';
import ConversionSuggestionsCard from '@/features/retirement-access/components/ConversionSuggestionsCard';
import { useRetirementAccess } from '@/features/retirement-access/hooks/useRetirementAccess';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { formatCurrencyWithCode } from '@/lib/utils';

export default function RetirementIncomePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth>
        <RetirementIncomeContent />
      </RequireAuth>
    </Suspense>
  );
}

function RetirementIncomeContent() {
  const { userId, currencyCode } = useCurrentUser();
  const { data: access, isLoading } = useRetirementAccess(userId);
  const fc = (v: number) => formatCurrencyWithCode(v, currencyCode);
  const num = (v: string) => {
    const parsed = Number(v);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  return (
    <PageShell>
      <PageHeader
        icon={KeyRound}
        title="Retirement Income"
        subtitle="Record HSA receipts and Roth conversions — the facts that drive the withdrawal plan on the Future page."
      />

      {isLoading || !access ? (
        <PageLoader label="Loading your access ladder…" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Available to reimburse"
              value={fc(num(access.hsaSummary.availableToReimburse))}
              valueClassName="text-success"
              hint="Saved receipts minus reimbursements already taken."
            />
            <StatCard
              label="Saved receipts"
              value={fc(num(access.hsaSummary.totalReceipts))}
              hint="Qualified expenses you paid out of pocket."
            />
            <StatCard
              label="Reimbursed so far"
              value={fc(num(access.hsaSummary.totalReimbursed))}
              hint="Tax-free withdrawals you have already taken."
            />
          </div>

          <AccessTimelineCard
            buckets={access.rothBuckets}
            hsaAvailable={num(access.hsaSummary.availableToReimburse)}
            fc={fc}
          />

          <HsaLadderCard receipts={access.hsaReceipts} />
          <ReimbursementsCard reimbursements={access.hsaReimbursements} />
          <ConversionSuggestionsCard conversions={access.rothConversions} />

          <RothConversionsCard conversions={access.rothConversions} buckets={access.rothBuckets} />
        </>
      )}
    </PageShell>
  );
}
