'use client';

import { Suspense, useEffect, useState } from 'react';

import dayjs from 'dayjs';
import Link from 'next/link';
import { MoveLeft, MoveRight, RefreshCw, Receipt, Wallet } from 'lucide-react';

import { useBudgetContext } from '@/features/budget/providers';
import { useRegenerateBudget } from '@/features/budget/hooks';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { StatCard } from '@/components/common/StatCard';
import { CategoriesTable } from '@/features/categories/components/CategoriesTable';
import { CreateExpenseDialog } from '@/features/expenses/components/dialogs/CreateExpenseDialog';
import { ExpensesTable } from '@/features/expenses/components/ExpenseTable';
import { CreateIncomeDialog } from '@/features/income/components/dialogs/CreateIncomeDialog';
import { IncomeTable } from '@/features/income/components/IncomeTable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { isMoneyGreaterThanOrEqualWithTolerance } from '@/features/planning/lib/constants';
import { getMonthPayrollIncomes } from '@/features/planning/lib/paycheck';
import { usePlannerHydration } from '@/features/planning/hooks/usePlannerHydration';
import { usePlannerState } from '@/features/planning/providers/PlannerStateProvider';
import { usePaycheckDeductions } from '@/features/planning/hooks/planner/usePaycheckDeductions';
import useTaxYear from '@/features/planning/hooks/planner/useTaxYear';
import { useTabParam } from '@/lib/hooks/useTabParam';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { formatCurrencyWithCode } from '@/lib/utils';

const BUDGET_TABS = ['categories', 'expenses', 'income'] as const;

export default function BudgetPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RequireAuth>
        <BudgetContent />
      </RequireAuth>
    </Suspense>
  );
}

const BudgetContent = () => {
  const { budget, getBudgetForDate, refetchBudget, refetchIncomes, refetchCategories } =
    useBudgetContext();
  const { regenerateBudgetMonth } = useRegenerateBudget();
  const { filingStatus, deductionType, currencyCode } = useCurrentUser();

  // Paycheck income comes from the planner: people + accounts + withholdings
  // feed the per-person waterfall that generates this month's payday incomes.
  usePlannerHydration();
  const { plannerPeople, plannerAccounts } = usePlannerState();
  const { deductions: allWithholdings } = usePaycheckDeductions(null);
  const taxTables = useTaxYear(filingStatus);

  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenerateMessage, setRegenerateMessage] = useState('');
  const [activeTab, setActiveTab] = useTabParam('expenses', BUDGET_TABS);

  useEffect(() => {
    getBudgetForDate(currentYear, currentMonth);
  }, [currentMonth, currentYear, getBudgetForDate]);

  const resetMonthActions = () => {
    setRegenerateMessage('');
    setConfirmRegenerate(false);
  };

  const getNextBudget = () => {
    resetMonthActions();
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const getPreviousBudget = () => {
    resetMonthActions();
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const isBudgetDifferencePositive = isMoneyGreaterThanOrEqualWithTolerance(
    Number(budget?.monthlyIncome ?? 0) - Number(budget?.monthlyExpenses ?? 0),
    0,
  );

  const monthLabel = dayjs(new Date(currentYear, currentMonth)).format('MMMM YYYY');
  const difference = budget
    ? Number(budget.monthlyIncome ?? 0) - Number(budget.monthlyExpenses ?? 0)
    : 0;

  const handleRegenerate = async () => {
    setRegenerating(true);
    setRegenerateMessage('');
    try {
      const payrollIncomes = getMonthPayrollIncomes(
        plannerPeople,
        plannerAccounts,
        allWithholdings,
        taxTables,
        deductionType,
        currentYear,
        currentMonth + 1,
      );
      await regenerateBudgetMonth(currentYear, currentMonth + 1, payrollIncomes);
      await Promise.all([refetchBudget(), refetchIncomes(), refetchCategories()]);
      setRegenerateMessage(`Income and recurring templates regenerated for ${monthLabel}.`);
    } catch {
      setRegenerateMessage('Failed to regenerate recurring templates. Please try again.');
    } finally {
      setRegenerating(false);
      setConfirmRegenerate(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        icon={Wallet}
        title="Budget"
        subtitle={`Plan and track ${monthLabel} income, spending, and categories.`}
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={getPreviousBudget}
            title="Previous Month"
            aria-label="Previous month"
          >
            <MoveLeft />
          </Button>
          <span className="min-w-36 text-center text-sm font-medium">{monthLabel}</span>
          <Button
            variant="outline"
            size="icon"
            onClick={getNextBudget}
            title="Next Month"
            aria-label="Next month"
          >
            <MoveRight />
          </Button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Income"
          value={budget ? formatCurrencyWithCode(Number(budget.monthlyIncome), currencyCode) : '—'}
        />
        <StatCard
          label="Expenses"
          value={
            budget ? formatCurrencyWithCode(Number(budget.monthlyExpenses), currencyCode) : '—'
          }
        />
        <StatCard
          label="Difference"
          value={budget ? formatCurrencyWithCode(difference, currencyCode) : '—'}
          valueClassName={
            budget ? (isBudgetDifferencePositive ? 'text-success' : 'text-destructive') : undefined
          }
          hint={
            budget
              ? isBudgetDifferencePositive
                ? 'Income covers planned expenses.'
                : 'Planned expenses exceed income.'
              : 'Loading this month’s budget…'
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <CreateIncomeDialog />
          <CreateExpenseDialog />
          <Link href="/expenses">
            <Button variant="outline" className="gap-2">
              <Receipt className="h-4 w-4" />
              Recurring Expenses
            </Button>
          </Link>
        </div>
        {!confirmRegenerate && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground gap-1"
            onClick={() => setConfirmRegenerate(true)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Regenerate Month
          </Button>
        )}
      </div>

      {confirmRegenerate ? (
        <div className="border-warning/30 bg-warning/10 flex w-full flex-col items-center gap-3 rounded-lg border px-4 py-3 text-sm sm:flex-row">
          <span className="text-warning flex-1">
            This will delete and re-generate all template-sourced rows for{' '}
            <strong>{monthLabel}</strong>. Continue?
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              disabled={regenerating}
              onClick={() => void handleRegenerate()}
            >
              {regenerating ? 'Regenerating...' : 'Confirm'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={regenerating}
              onClick={() => setConfirmRegenerate(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {regenerateMessage ? (
        regenerateMessage.startsWith('Failed') ? (
          <ErrorState title="Couldn't regenerate this month" description={regenerateMessage} />
        ) : (
          <div className="border-success/30 bg-success/10 text-success rounded-lg border px-3 py-2 text-sm">
            {regenerateMessage}
          </div>
        )
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as typeof activeTab)}
        className="flex w-full flex-col gap-4"
      >
        <TabsList className="w-fit">
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="income">Income</TabsTrigger>
        </TabsList>
        <TabsContent value="categories">
          <CategoriesTable />
        </TabsContent>
        <TabsContent value="expenses">
          <ExpensesTable />
        </TabsContent>
        <TabsContent value="income">
          <IncomeTable />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
};
