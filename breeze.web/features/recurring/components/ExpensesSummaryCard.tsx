'use client';
import { StatCard } from '@/components/common/StatCard';
import {
  RecurringExpenseTemplate,
  getRecurringExpensesMonthlyTotal,
} from '@/features/recurring/hooks/recurringTemplateServices';
import { formatCurrencyWithCode } from '@/lib/utils';

interface ExpensesSummaryCardProps {
  templates: RecurringExpenseTemplate[];
  currencyCode: string;
}

export function ExpensesSummaryCard({ templates, currencyCode }: ExpensesSummaryCardProps) {
  const fc = (v: number) => formatCurrencyWithCode(v, currencyCode);
  const totalMonthly = getRecurringExpensesMonthlyTotal(templates);
  const totalYearly = totalMonthly * 12;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <StatCard label="Monthly Total" value={fc(totalMonthly)} />
      <StatCard label="Yearly Total" value={fc(totalYearly)} />
    </div>
  );
}
