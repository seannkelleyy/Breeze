'use client';

import { Suspense, useState } from 'react';
import { Line } from 'recharts';
import { TrendingDown } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ChartConfig } from '@/components/ui/chart';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { StatCard } from '@/components/common/StatCard';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { FormattedNumberInput } from '@/components/common/form/FormattedNumberInput';
import BreezeLineChart from '@/components/common/charts/BreezeLineChart';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { useDebtPayoffPlan } from '@/features/debts/hooks/useDebtPayoffPlan';
import { formatMonthYear, parseLocalDate } from '@/lib/dates';
import { formatCurrencyWithCode } from '@/lib/utils';
import { CHART_PALETTE } from '@/lib/chartPalette';

const debtFreeDate = (months: number | null): string => {
  if (months === null) return 'Never at this rate';
  const start = parseLocalDate(new Date());
  if (!start) return '';
  return formatMonthYear(start.add(months, 'month'));
};

export default function DebtsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth>
        <DebtsContent />
      </RequireAuth>
    </Suspense>
  );
}

function DebtsContent() {
  const { currencyCode, payoffStrategy, updatePayoffStrategy } = useCurrentUser();
  const fc = (v: number) => formatCurrencyWithCode(v, currencyCode);

  const [extraPayment, setExtraPayment] = useState(0);
  const { debts, plan, isLoading } = useDebtPayoffPlan(extraPayment);

  const chartConfig: ChartConfig = {};
  debts.forEach((debt, index) => {
    chartConfig[debt.id] = { label: debt.name, color: CHART_PALETTE[index % CHART_PALETTE.length] };
  });

  // Sample the timeline so long plans stay chartable.
  const chartStep = Math.max(1, Math.ceil(plan.timeline.length / 240));
  const chartData = plan.timeline.filter(
    (_, i) => i % chartStep === 0 || i === plan.timeline.length - 1,
  );

  const nameById = Object.fromEntries(debts.map((d) => [d.id, d.name]));

  if (isLoading) {
    return (
      <PageShell>
        <PageHeader
          icon={TrendingDown}
          title="Debt Payoff"
          subtitle="Avalanche or snowball — the order, the timeline, and what the extra payment saves."
        />
        <PageLoader label="Loading your debts…" />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        icon={TrendingDown}
        title="Debt Payoff"
        subtitle="Avalanche or snowball — the order, the timeline, and what the extra payment saves."
      />

      {debts.length === 0 ? (
        <EmptyState
          icon={TrendingDown}
          title="No open debts"
          description="Add liabilities on the Accounts page to plan a payoff."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_220px]">
            <div className="space-y-1">
              <Label>Strategy</Label>
              <Select
                value={payoffStrategy}
                onValueChange={(v) => updatePayoffStrategy(v as 'AVALANCHE' | 'SNOWBALL')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVALANCHE">Avalanche — highest interest rate first</SelectItem>
                  <SelectItem value="SNOWBALL">Snowball — smallest balance first</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Extra payment / month</Label>
              <FormattedNumberInput
                value={extraPayment}
                onValueChange={setExtraPayment}
                maxFractionDigits={2}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Debt-free"
              value={debtFreeDate(plan.debtFreeMonth)}
              valueClassName="text-success"
              hint={
                plan.debtFreeMonth !== null ? `${plan.debtFreeMonth} months from now` : undefined
              }
            />
            <StatCard
              label="Interest saved"
              value={fc(plan.interestSaved)}
              valueClassName="text-success"
              hint={`vs minimums only, rolled (${fc(plan.totalInterest)} still paid)`}
            />
            <StatCard
              label="Months saved"
              value={plan.monthsSaved !== null ? `${plan.monthsSaved} months` : '—'}
              hint={`Minimums-only: ${debtFreeDate(plan.baseline.debtFreeMonth)}`}
            />
          </div>

          {plan.unpayable.length > 0 && (
            <Card>
              <CardContent className="text-destructive py-4 text-sm">
                These debts charge more monthly interest than their minimum covers, so the balance
                grows no matter what: {plan.unpayable.map((id) => nameById[id]).join(', ')}. Raise
                the minimums on the Accounts page.
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Payoff order</CardTitle>
              <CardDescription>
                {payoffStrategy === 'AVALANCHE'
                  ? 'Highest interest rate first — the cheapest path on paper.'
                  : 'Smallest balance first — the fastest wins to build momentum.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-1">
              {plan.perDebt
                .slice()
                .sort((a, b) => (a.payoffMonth ?? 99999) - (b.payoffMonth ?? 99999))
                .map((debtResult, index) => (
                  <div
                    key={debtResult.id}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                        {index + 1}
                      </span>
                      <span className="truncate font-medium">{debtResult.name}</span>
                    </div>
                    <div className="text-muted-foreground flex shrink-0 gap-4 text-xs">
                      <span>
                        {debtResult.payoffMonth !== null
                          ? debtFreeDate(debtResult.payoffMonth)
                          : 'never'}
                      </span>
                      <span>{fc(debtResult.totalInterest)} interest</span>
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Balance timeline</CardTitle>
              <CardDescription>
                Every debt&apos;s balance month by month under this plan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BreezeLineChart
                config={chartConfig}
                className="h-[260px] w-full"
                data={chartData}
                xAxisDataKey="month"
                margin={{ top: 8, right: 16, bottom: 8, left: 0 }}
                leftAxis={{
                  yAxisId: 'left',
                  tickFormatter: (value: number) => {
                    if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
                    if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(0)}k`;
                    return `${value}`;
                  },
                }}
                tooltipFormatter={(value: number, name: string) => `${fc(value)} — ${name}`}
              >
                {debts.map((debt) => (
                  <Line
                    key={debt.id}
                    type="monotone"
                    dataKey={debt.id}
                    stroke={`var(--color-${debt.id})`}
                    strokeWidth={2}
                    dot={false}
                    yAxisId="left"
                  />
                ))}
              </BreezeLineChart>
            </CardContent>
          </Card>
        </>
      )}
    </PageShell>
  );
}
