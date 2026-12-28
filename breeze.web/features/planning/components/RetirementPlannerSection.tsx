'use client';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormattedNumberInput } from '@/components/common/form/FormattedNumberInput';
import { InfoTip } from '@/components/common/InfoTip';
import { Stat } from '@/components/common/Stat';
import { cn, formatCurrencyWithCode } from '@/lib/utils';
import { usePlannerState } from '../providers/PlannerStateProvider';
import { PLANNER_DEFAULT_INCOME_REPLACEMENT_RATE } from '../lib/constants';
import { getMonthlyContribution } from '../lib/plannerMath';

interface Milestone {
  label: string;
  target: number;
  achievementAge: number | null;
  yearsToAchieve: number | null;
}

interface RetirementPlannerSectionProps {
  milestones: Milestone[];
  currentAge: number;
  targetAge: number;
  /** Investable (income-generating) assets only — excludes home/vehicle equity. */
  investmentStartingBalance: number;
  /** Real (inflation-adjusted) weighted return, in percent. */
  realWeightedAnnualRate: number;
  projectedNetWorthAtTargetAge: number;
  totalPlannedMonthlyInvestment: number;
  currencyCode: string;
}

export function RetirementPlannerSection({
  milestones,
  currentAge,
  targetAge,
  investmentStartingBalance,
  realWeightedAnnualRate,
  projectedNetWorthAtTargetAge,
  totalPlannedMonthlyInvestment,
  currencyCode,
}: RetirementPlannerSectionProps) {
  const fc = (v: number) => formatCurrencyWithCode(v, currencyCode);
  const { plannerSummary, plannerDesiredInvestmentAmount, setPlannerDesiredInvestmentAmount } =
    usePlannerState();
  const annualHouseholdIncome = plannerSummary?.annualHouseholdIncome ?? 0;
  const plannedMonthlyRate = plannerSummary?.currentSavingsRateTotalPercent ?? 0;
  const freedomTarget = plannerSummary?.financialFreedomTarget ?? 0;
  const annualNeedAtRetirement = plannerSummary?.annualNeedAtRetirement ?? 0;

  const yearsToGoal = Math.max(0, targetAge - currentAge);

  const rows = milestones.map((m) => {
    const requiredMonthly = getMonthlyContribution(
      m.target,
      investmentStartingBalance,
      realWeightedAnnualRate,
      yearsToGoal,
    );
    const requiredRate =
      annualHouseholdIncome > 0 ? (requiredMonthly * 12 * 100) / annualHouseholdIncome : 0;
    const progressPct = m.target > 0 ? (investmentStartingBalance / m.target) * 100 : 0;
    return {
      ...m,
      requiredRate,
      progressPct,
      isEditable: m.label === 'Custom',
    };
  });

  if (!plannerSummary) {
    return null;
  }

  const gridCls =
    'grid grid-cols-[1.3fr_0.9fr_1fr_3rem] gap-2 sm:grid-cols-[1.4fr_0.8fr_1.1fr_0.6fr_3rem_3.5rem_3.5rem]';

  return (
    <Card className="bg-muted/50">
      <CardHeader>
        <CardTitle>Retirement Milestones</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <Stat
            label="Investable Assets"
            value={fc(investmentStartingBalance)}
            hint="income-generating only"
          />
          <Stat
            label="Planned Monthly"
            value={fc(totalPlannedMonthlyInvestment)}
            hint={`${fc(totalPlannedMonthlyInvestment * 12)} per year`}
          />
          <Stat label="Savings Rate" value={`${plannedMonthlyRate.toFixed(1)}%`} />
          <Stat label={`Projected at Age ${targetAge}`} value={fc(projectedNetWorthAtTargetAge)} />
          <Stat
            label="Retirement Spending"
            value={
              <Link
                href="/expenses"
                className="group inline-flex items-baseline hover:underline"
                title="Based on your recurring expenses — click to edit"
              >
                <span>{fc(annualNeedAtRetirement / 12)}</span>
                <span className="text-muted-foreground ml-1 text-xs font-normal">per month</span>
              </Link>
            }
            hint={
              <>
                {fc(annualNeedAtRetirement)} per year · from your{' '}
                <Link href="/expenses" className="underline-offset-2 hover:underline">
                  recurring expenses
                </Link>
              </>
            }
          />
          <Stat label="Weighted Return" value={`${realWeightedAnnualRate.toFixed(2)}%`} />
        </div>

        <div className="space-y-1 border-t pt-4">
          <div className={cn(gridCls, 'px-2')}>
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Milestone
            </p>
            <p className="text-muted-foreground text-right text-xs font-medium tracking-wide uppercase">
              Target
            </p>
            <p className="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium tracking-wide uppercase">
              Progress
              <InfoTip text="Current investable assets as a share of this target." />
            </p>
            <p className="text-muted-foreground text-right text-xs font-medium tracking-wide uppercase">
              Age
            </p>
            <p className="text-muted-foreground hidden items-center justify-end gap-1 text-right text-xs font-medium tracking-wide uppercase sm:flex">
              Req. Rate
              <InfoTip text="Monthly contribution needed as a percentage of gross household income." />
            </p>
            <p className="text-muted-foreground hidden items-center justify-end gap-1 text-right text-xs font-medium tracking-wide uppercase sm:flex">
              In
              <InfoTip text="Years until this milestone is reached." />
            </p>
            <p className="text-muted-foreground hidden items-center justify-end gap-1 text-right text-xs font-medium tracking-wide uppercase sm:flex">
              Year
              <InfoTip text="Calendar year this milestone is reached." />
            </p>
          </div>
          {rows.map((m) => {
            const achieved = m.achievementAge !== null && m.achievementAge <= currentAge;
            const onTrack = plannedMonthlyRate >= m.requiredRate;
            return (
              <div
                key={m.label}
                className={cn(
                  gridCls,
                  'items-center rounded-md px-2 py-1.5 text-sm',
                  achieved && 'bg-success/5',
                )}
              >
                <div className="min-w-0">
                  <p className={cn('truncate font-medium', achieved && 'text-success')}>
                    {m.label}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {m.label === 'Income replacement'
                      ? `Replaces ${PLANNER_DEFAULT_INCOME_REPLACEMENT_RATE}% of income`
                      : m.label === 'Custom'
                        ? 'Your own target amount'
                        : `${((m.target / (freedomTarget || 1)) * 100).toFixed(0)}% of freedom target`}
                  </p>
                </div>
                {m.isEditable ? (
                  <FormattedNumberInput
                    id="custom-target-amount"
                    value={plannerDesiredInvestmentAmount}
                    onValueChange={setPlannerDesiredInvestmentAmount}
                    min={0}
                    maxFractionDigits={0}
                    inputMode="numeric"
                  />
                ) : (
                  <p className="text-right font-medium">{fc(m.target)}</p>
                )}
                <div className="flex items-center gap-2">
                  <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        m.progressPct >= 100 ? 'bg-success' : 'bg-info',
                      )}
                      style={{ width: `${Math.min(100, m.progressPct)}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      'w-10 text-right text-xs',
                      m.progressPct >= 100 ? 'text-success font-medium' : 'text-muted-foreground',
                    )}
                  >
                    {m.progressPct.toFixed(0)}%
                  </span>
                </div>
                <p className="text-right">
                  {m.achievementAge !== null ? (
                    <span className={cn(achieved && 'text-success font-medium')}>
                      {achieved ? '✓ ' : ''}
                      {m.achievementAge}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </p>
                <p
                  className={cn(
                    'hidden text-right text-xs font-medium sm:block',
                    onTrack ? 'text-success' : 'text-destructive',
                  )}
                >
                  {m.requiredRate.toFixed(1)}%
                </p>
                <p className="hidden text-right text-xs sm:block">
                  {m.yearsToAchieve === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : m.yearsToAchieve === 0 ? (
                    <span className="text-success font-medium">Now</span>
                  ) : (
                    `${m.yearsToAchieve} yrs`
                  )}
                </p>
                <p className="text-muted-foreground hidden text-right text-xs sm:block">
                  {m.yearsToAchieve === null ? '—' : new Date().getFullYear() + m.yearsToAchieve}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
