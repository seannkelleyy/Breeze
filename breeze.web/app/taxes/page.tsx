'use client';
import Link from 'next/link';

import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { Stat } from '@/components/common/Stat';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { usePlannerHydration } from '@/features/planning/hooks/usePlannerHydration';
import { usePlannerState } from '@/features/planning/providers/PlannerStateProvider';
import { usePaycheckDeductions } from '@/features/planning/hooks/planner/usePaycheckDeductions';
import useTaxYear from '@/features/planning/hooks/planner/useTaxYear';
import { computeHouseholdWaterfall } from '@/features/planning/lib/paycheck';
import { computeTaxScenario, householdPretaxReductions } from '@/features/taxes/lib/taxScenario';
import { ADDITIONAL_MEDICARE_THRESHOLDS } from '@/lib/calc/payrollWages';
import { TaxScenarioColumns } from '@/features/taxes/components/TaxScenarioColumns';
import { BracketLadder } from '@/features/taxes/components/BracketLadder';
import { buildBracketLadder } from '@/features/taxes/lib/taxScenario';
import { WealthByTreatmentBar } from '@/features/taxes/components/WealthByTreatmentBar';
import { getWealthByTaxTreatment } from '@/features/taxes/lib/wealthByTaxTreatment';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Percent } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatCurrencyWithCode } from '@/lib/utils';
import { HelpDisclosure } from '@/components/common/HelpDisclosure';
import { InfoTip } from '@/components/common/InfoTip';

export default function TaxesPage() {
  return (
    <RequireAuth>
      <TaxesContent />
    </RequireAuth>
  );
}

function TaxesContent() {
  const { currencyCode } = useCurrentUser();
  usePlannerHydration();
  const { plannerPeople, plannerAccounts } = usePlannerState();
  const { deductions: withholdings } = usePaycheckDeductions(null);
  const { filingStatus, updateFilingStatus, deductionType } = useCurrentUser();
  const taxTables = useTaxYear(filingStatus);

  const fc = (v: number) => formatCurrencyWithCode(v, currencyCode);

  const scenario = (() => {
    if (!taxTables || plannerPeople.length === 0) return null;
    const waterfall = computeHouseholdWaterfall(
      plannerPeople,
      plannerAccounts,
      withholdings,
      taxTables,
      deductionType,
    );
    const grossIncome = waterfall.grossMonthly * 12;
    const reductions = householdPretaxReductions(waterfall);
    return {
      waterfall,
      baseline: computeTaxScenario(
        'Without tax-advantaged accounts',
        grossIncome,
        0,
        0,
        taxTables,
        deductionType,
        ADDITIONAL_MEDICARE_THRESHOLDS[filingStatus] ?? Number.POSITIVE_INFINITY,
      ),
      current: computeTaxScenario(
        'Your setup today',
        grossIncome,
        reductions.incomeTax,
        reductions.ficaExempt,
        taxTables,
        deductionType,
        ADDITIONAL_MEDICARE_THRESHOLDS[filingStatus] ?? Number.POSITIVE_INFINITY,
      ),
    };
  })();
  const { waterfall, baseline, current } = scenario ?? {};
  const wealth = getWealthByTaxTreatment(plannerAccounts);

  const loading = !scenario || !waterfall || !taxTables;
  const filingStatusLabel =
    filingStatus === 'MFJ'
      ? 'Married filing jointly'
      : filingStatus === 'MFS'
        ? 'Married filing separately'
        : filingStatus === 'HOH'
          ? 'Head of household'
          : 'Single';
  const deductionLabel = deductionType === 'ITEMIZED' ? 'itemized' : 'standard';

  return (
    <PageShell>
      <PageHeader
        icon={Percent}
        title="Taxes"
        subtitle={
          taxTables
            ? `${taxTables.year} federal brackets · ${filingStatusLabel} · ${deductionLabel} deduction`
            : 'Where your income lands in the federal brackets.'
        }
      >
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">Filing status</span>
          <Select value={filingStatus} onValueChange={updateFilingStatus}>
            <SelectTrigger className="h-8 w-56 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SINGLE">Single</SelectItem>
              <SelectItem value="MFJ">Married filing jointly</SelectItem>
              <SelectItem value="MFS">Married filing separately</SelectItem>
              <SelectItem value="HOH">Head of household</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </PageHeader>

      {loading || !baseline || !current ? (
        plannerPeople.length === 0 ? (
          <EmptyState
            icon={Percent}
            title="No household members yet"
            description={
              <>
                Add household members on the{' '}
                <Link href="/people" className="text-foreground underline underline-offset-2">
                  People page
                </Link>{' '}
                to model your taxes.
              </>
            }
          />
        ) : (
          <PageLoader label="Loading tax tables…" />
        )
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>The pre-tax effect</CardTitle>
              <CardDescription>Same income, with and without your pre-tax moves.</CardDescription>
              <HelpDisclosure label="What the two bars compare" className="mt-1">
                <p>
                  &ldquo;Just income&rdquo; taxes your full gross income with no reductions.
                  &ldquo;Your setup today&rdquo; applies the pre-tax 401(k)/HSA contributions,
                  payroll withholdings, and deduction from the next card.
                </p>
              </HelpDisclosure>
            </CardHeader>
            <CardContent className="space-y-6">
              <TaxScenarioColumns
                baseline={baseline}
                current={current}
                brackets={taxTables.brackets}
                currencyCode={currencyCode}
              />
              <BracketLadder
                rows={buildBracketLadder(current.taxableIncome, taxTables.brackets)}
                currencyCode={currencyCode}
              />
              <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-3">
                <Stat
                  label="Tax saved per year"
                  value={fc(baseline.totalTax - current.totalTax)}
                  valueClassName="text-success"
                />
                <Stat
                  label="Effective rate"
                  value={
                    <>
                      {(baseline.effectiveRate * 100).toFixed(1)}%{' '}
                      <span className="text-muted-foreground text-sm">→</span>{' '}
                      {(current.effectiveRate * 100).toFixed(1)}%
                    </>
                  }
                />
                <Stat label="Pre-tax reductions" value={fc(current.pretaxReductions)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>What you&apos;re doing to lower your taxes</CardTitle>
              <CardDescription>What comes out of income before brackets apply.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  Pre-tax 401(k) / HSA contributions
                  <InfoTip text="Only the pre-tax share of your contributions counts here — Roth portions are taxed now. Includes your household's split elections." />
                </span>
                <span className="font-medium">{fc(waterfall.pretaxSavingsMonthly * 12)}/yr</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  Pre-tax withholdings (insurance, FSA…)
                  <InfoTip text="Payroll deductions without an account behind them — managed per person on the People page." />
                </span>
                <span className="font-medium">
                  {fc(waterfall.pretaxWithholdingsMonthly * 12)}/yr
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  {deductionType === 'ITEMIZED' ? 'Itemized deduction' : 'Standard deduction'}
                  <InfoTip text="Subtracted from income before brackets apply. Itemized amounts aren't modeled line-by-line, so itemized filers show $0 here." />
                </span>
                <span className="font-medium">{fc(current.deduction)}/yr</span>
              </div>
              <HelpDisclosure label="What's not included" className="border-t pt-3">
                <p>
                  Employer match isn&apos;t income to you and doesn&apos;t affect your taxes. Roth
                  contributions are also excluded — they&apos;re taxed now and grow tax-free.
                </p>
              </HelpDisclosure>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Wealth by tax treatment</CardTitle>
              <CardDescription>Your investment wealth by how it&apos;s taxed.</CardDescription>
            </CardHeader>
            <CardContent>
              <WealthByTreatmentBar
                buckets={wealth.buckets}
                totalInvestment={wealth.totalInvestment}
                currencyCode={currencyCode}
              />
            </CardContent>
          </Card>
        </>
      )}
    </PageShell>
  );
}
