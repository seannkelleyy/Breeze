'use client';
import { Suspense, useEffect, useRef } from 'react';
import { TrendingUp } from 'lucide-react';
import { usePlannerModel, useFetchPlanner } from '@/features/planning/hooks/planner/index';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { usePlannerState } from '@/features/planning/providers/PlannerStateProvider';
import { usePlannerUiState } from '@/features/planning/hooks/usePlannerUiState';
import { usePlaidConnections, useSyncPlaidConnection } from '@/features/connections/hooks/usePlaid';

import { ProjectionsSection } from '@/features/planning/components/ProjectionsSection';
import { CurrentSnapshotSection } from '@/features/planning/components/CurrentSnapshotSection';
import { RetirementPlannerSection } from '@/features/planning/components/RetirementPlannerSection';
import RetirementIncomeSection from '@/features/planning/components/RetirementIncomeSection';
import { getDefaultAssetFinanceDetailsForAccount } from '@/features/planning/lib/projection';

export default function PlannerPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth>
        <PlannerContent />
      </RequireAuth>
    </Suspense>
  );
}

function PlannerContent() {
  const { userId, currencyCode } = useCurrentUser();
  const { data: connections } = usePlaidConnections(userId);
  const { mutate: syncConnection } = useSyncPlaidConnection();
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    if (!connections || connections.length === 0 || hasSyncedRef.current) return;
    hasSyncedRef.current = true;
    for (const conn of connections) {
      syncConnection(conn.id);
    }
  }, [connections, syncConnection]);

  const { collapsedSections, toggleSection } = usePlannerUiState();
  const { data: plannerData } = useFetchPlanner();

  const { setPlannerAccounts, setPlannerPeople, setPlannerAssetFinanceDetailsByAccountId } =
    usePlannerState();
  const { setInflationRate, setSafeWithdrawalRate, setCurrencyCode } = useCurrentUser();

  useEffect(() => {
    if (!plannerData) return;
    setPlannerAccounts(plannerData.accounts);
    if (plannerData.people.length > 0) {
      setPlannerPeople(plannerData.people);
    }
    setPlannerAssetFinanceDetailsByAccountId((prev) => {
      const next = { ...prev };
      for (const a of plannerData.accounts) {
        if (a.homeGrowthProfile || a.vehicleDepreciationProfile || a.linkedLiabilityId) {
          const details = getDefaultAssetFinanceDetailsForAccount(a);
          if (a.linkedLiabilityId) {
            const liability = plannerData.accounts.find((l) => l.id === a.linkedLiabilityId);
            if (liability) {
              details.hasLoan = true;
              details.currentLoanBalance = liability.startingBalance;
              details.loanInterestRate = liability.annualRate;
              details.loanMonthlyPayment = liability.contributionValue;
              details.originalLoanAmount =
                liability.originalLoanAmount ?? details.originalLoanAmount;
            }
          }
          next[a.id] = details;
        }
      }
      return next;
    });
    setInflationRate(plannerData.inflationRate);
    setSafeWithdrawalRate(plannerData.safeWithdrawalRate);
    setCurrencyCode(plannerData.currencyCode);
  }, [
    plannerData,
    setPlannerAccounts,
    setPlannerPeople,
    setPlannerAssetFinanceDetailsByAccountId,
    setInflationRate,
    setSafeWithdrawalRate,
    setCurrencyCode,
  ]);

  const {
    accounts,
    currentAge,
    targetAge,
    financialMathSnapshot,
    projectionRows,
    withdrawalRows,
    accountBreakdownRows,
    dynamicChartConfig,
    milestones,
    totalStartingBalance,
    investmentStartingBalance,
    realWeightedAnnualRate,
    projectedNetWorthAtTargetAge,
    totalPlannedMonthlyInvestment,
    totalAssets,
    totalLiabilities,
    currentSavingsRate,
    projectionEndAge,
    setProjectionEndAge,
    setRetirementAgeOverride,
    marketAdjustment,
    setMarketAdjustment,
    householdPeople,
    portfolioAverageRates,
  } = usePlannerModel();

  return (
    <PageShell>
      <PageHeader
        icon={TrendingUp}
        title="Future"
        subtitle="Track your path to financial independence"
      />

      <CurrentSnapshotSection
        snapshot={financialMathSnapshot}
        accounts={accounts}
        totalStartingBalance={totalStartingBalance}
        projectedNetWorthAtTargetAge={projectedNetWorthAtTargetAge}
        targetAge={targetAge}
        totalPlannedMonthlyInvestment={totalPlannedMonthlyInvestment}
        currentSavingsRate={currentSavingsRate}
        totalAssets={totalAssets}
        totalLiabilities={totalLiabilities}
        people={householdPeople}
        currencyCode={currencyCode}
      />

      <RetirementPlannerSection
        milestones={milestones}
        currentAge={currentAge}
        targetAge={targetAge}
        investmentStartingBalance={investmentStartingBalance}
        realWeightedAnnualRate={realWeightedAnnualRate}
        projectedNetWorthAtTargetAge={projectedNetWorthAtTargetAge}
        totalPlannedMonthlyInvestment={totalPlannedMonthlyInvestment}
        currencyCode={currencyCode}
      />

      <ProjectionsSection
        currentAge={currentAge}
        targetAge={targetAge}
        retirementAge={targetAge}
        setRetirementAge={setRetirementAgeOverride}
        marketAdjustment={marketAdjustment}
        setMarketAdjustment={setMarketAdjustment}
        portfolioAverageRates={portfolioAverageRates}
        chartConfig={dynamicChartConfig}
        projectionRows={projectionRows}
        accounts={accounts}
        accountBreakdownRows={accountBreakdownRows}
        projectionEndAge={projectionEndAge}
        setProjectionEndAge={setProjectionEndAge}
        collapses={{
          accountBreakdown: collapsedSections['accountBreakdown'],
          onToggle: toggleSection,
        }}
      />

      <RetirementIncomeSection rows={withdrawalRows ?? []} projectionEndAge={projectionEndAge} />
    </PageShell>
  );
}
