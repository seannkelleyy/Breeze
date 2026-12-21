'use client';

import { Suspense, useState } from 'react';

import { FormattedNumberInput } from '@/components/common/form/FormattedNumberInput';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PlannerToolsCard } from '@/features/mortgage/components/PlannerToolsCard';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { useHomeMortgagePairs } from '@/features/mortgage/hooks/useHomeMortgagePairs';
import { formatCurrencyWithCode } from '@/lib/utils';
import { Home } from 'lucide-react';

const clamp = (value: number, min = 0) => (Number.isFinite(value) ? Math.max(min, value) : min);

const MortgageTools = () => {
  const { currencyCode } = useCurrentUser();
  const formatCurrency = (value: number) =>
    formatCurrencyWithCode(value, currencyCode, { maximumFractionDigits: 0 });
  const { data: pairs } = useHomeMortgagePairs();

  const [selectedId, setSelectedId] = useState<string>('manual');
  const [isToolsCollapsed, setIsToolsCollapsed] = useState(false);

  const [mortgageBalance, setMortgageBalance] = useState(410000);
  const [mortgageOriginalAmount, setMortgageOriginalAmount] = useState(450000);
  const [mortgageRate, setMortgageRate] = useState(6.25);
  const [mortgagePayment, setMortgagePayment] = useState(2850);
  const [mortgageRemainingMonths, setMortgageRemainingMonths] = useState(324);
  const [homeValue, setHomeValue] = useState(625000);
  const [homeAnnualGrowthRate, setHomeAnnualGrowthRate] = useState(4);

  const handleSelectPair = (id: string) => {
    setSelectedId(id);
    if (id === 'manual') return;
    const pair = pairs?.find((p) => p.id === id);
    if (!pair) return;
    setMortgageBalance(pair.mortgageBalance);
    setMortgageOriginalAmount(pair.originalLoanAmount);
    setMortgageRate(pair.interestRate);
    setMortgagePayment(pair.monthlyPayment);
    setMortgageRemainingMonths(pair.remainingMonths);
    setHomeValue(pair.homeValue);
    setHomeAnnualGrowthRate(pair.homeAnnualGrowthRate);
  };

  const homeLoan = {
    accountName:
      selectedId === 'manual'
        ? 'Primary Home Loan'
        : (pairs?.find((p) => p.id === selectedId)?.label ?? 'Primary Home Loan'),
    currentBalance: clamp(mortgageBalance),
    originalLoanAmount: clamp(mortgageOriginalAmount),
    interestRate: clamp(mortgageRate),
    monthlyPayment: clamp(mortgagePayment),
    remainingMonths: Math.max(1, Math.round(clamp(mortgageRemainingMonths))),
    currentHomeValue: clamp(homeValue),
    homeAnnualGrowthRate: clamp(homeAnnualGrowthRate),
  };

  const hasPairs = (pairs?.length ?? 0) > 0;

  return (
    <PageShell>
      <PageHeader
        icon={Home}
        title="Mortgage Calculator"
        subtitle="Analyze amortization, refinance choices, and extra payment strategies."
      />

      <Card>
        <CardHeader>
          <CardTitle>Scenario Inputs</CardTitle>
          <CardDescription>
            {hasPairs
              ? 'Select a home from your planner or enter values manually.'
              : 'Set your current mortgage assumptions for the tools below.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {hasPairs && (
            <div className="col-span-full space-y-1">
              <Label>Home</Label>
              <Select value={selectedId} onValueChange={handleSelectPair}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual Entry</SelectItem>
                  {pairs!.map((pair) => (
                    <SelectItem key={pair.id} value={pair.id}>
                      {pair.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1">
            <Label>Mortgage Balance</Label>
            <FormattedNumberInput
              value={mortgageBalance}
              onValueChange={setMortgageBalance}
              maxFractionDigits={0}
            />
          </div>
          <div className="space-y-1">
            <Label>Original Loan Amount</Label>
            <FormattedNumberInput
              value={mortgageOriginalAmount}
              onValueChange={setMortgageOriginalAmount}
              maxFractionDigits={0}
            />
          </div>
          <div className="space-y-1">
            <Label>Mortgage Rate %</Label>
            <FormattedNumberInput
              value={mortgageRate}
              onValueChange={setMortgageRate}
              maxFractionDigits={3}
            />
          </div>
          <div className="space-y-1">
            <Label>Mortgage Payment</Label>
            <FormattedNumberInput
              value={mortgagePayment}
              onValueChange={setMortgagePayment}
              maxFractionDigits={0}
            />
          </div>
          <div className="space-y-1">
            <Label>Remaining Months</Label>
            <FormattedNumberInput
              value={mortgageRemainingMonths}
              onValueChange={setMortgageRemainingMonths}
              maxFractionDigits={0}
            />
          </div>
          <div className="space-y-1">
            <Label>Home Value</Label>
            <FormattedNumberInput
              value={homeValue}
              onValueChange={setHomeValue}
              maxFractionDigits={0}
            />
          </div>
          <div className="space-y-1">
            <Label>Home Growth %</Label>
            <FormattedNumberInput
              value={homeAnnualGrowthRate}
              onValueChange={setHomeAnnualGrowthRate}
              maxFractionDigits={2}
            />
          </div>
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsToolsCollapsed((prev) => !prev)}
            >
              {isToolsCollapsed ? 'Expand Tools' : 'Collapse Tools'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <PlannerToolsCard
        collapsed={isToolsCollapsed}
        toggleControl={null}
        formatCurrency={formatCurrency}
        homeLoan={homeLoan}
      />
    </PageShell>
  );
};

export default function MortgagePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <MortgageTools />
    </Suspense>
  );
}
