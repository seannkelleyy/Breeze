'use client';
import { CardLoader } from '@/components/common/CardLoader';
import { StatCard } from '@/components/common/StatCard';
import { Card, CardContent } from '@/components/ui/card';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { formatCurrencyWithCode } from '@/lib/utils';
import { TaxEstimate } from '@/features/taxes/hooks/useTaxEstimate';

interface TaxResultsProps {
  estimate: TaxEstimate | null | undefined;
  isLoading?: boolean;
}

// The API returns rates as fractions (0.1695 = 16.95%).
const formatPercent = (value: string | number) => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return `${(num * 100).toFixed(2)}%`;
};

export const TaxResults = ({ estimate, isLoading = false }: TaxResultsProps) => {
  const { currencyCode } = useCurrentUser();

  if (isLoading) {
    return (
      <Card>
        <CardContent>
          <CardLoader label="Calculating your tax estimate…" />
        </CardContent>
      </Card>
    );
  }

  if (!estimate) {
    return null;
  }

  const fc = (value: string | number) =>
    formatCurrencyWithCode(typeof value === 'string' ? parseFloat(value) : value, currencyCode, {
      maximumFractionDigits: 0,
    });

  const results = [
    {
      label: 'Taxable Income',
      value: estimate.taxableIncome,
      type: 'currency',
      hint: 'Income after deductions',
    },
    {
      label: 'Tax Owed',
      value: estimate.taxOwed,
      type: 'currency',
      hint: 'Federal tax for the year',
    },
    {
      label: 'Effective Tax Rate',
      value: estimate.effectiveRate,
      type: 'percent',
      hint: 'Average rate on taxable income',
    },
    {
      label: 'Marginal Tax Rate',
      value: estimate.marginalRate,
      type: 'percent',
      hint: 'Rate on your next dollar',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      {results.map((result) => (
        <StatCard
          key={result.label}
          label={result.label}
          value={result.type === 'currency' ? fc(result.value) : formatPercent(result.value)}
          hint={result.hint}
        />
      ))}
    </div>
  );
};
