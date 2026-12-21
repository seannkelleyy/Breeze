'use client';
import { Receipt } from 'lucide-react';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { RequireAuth } from '@/components/common/auth/RequireAuth';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { useRecurringExpenseManager } from '@/features/recurring/hooks/useRecurringExpenseManager';
import { ExpensesSummaryCard } from '@/features/recurring/components/ExpensesSummaryCard';
import { TransactionsCard } from '@/features/expenses/components/TransactionsCard';
import { RecurringExpenseList } from '@/features/recurring/components/RecurringExpenseList';

export default function ExpensesPage() {
  return (
    <RequireAuth>
      <ExpensesContent />
    </RequireAuth>
  );
}

function ExpensesContent() {
  const { currencyCode } = useCurrentUser();
  const { templates, isLoading, createTemplate, updateTemplate, deleteTemplate } =
    useRecurringExpenseManager();

  return (
    <PageShell>
      <PageHeader
        icon={Receipt}
        title="Monthly Expenses"
        subtitle="Fixed bills and flexible categories — what you expect to spend each month."
      />

      {isLoading ? (
        <PageLoader />
      ) : (
        <>
          <ExpensesSummaryCard templates={templates} currencyCode={currencyCode} />
          <TransactionsCard currencyCode={currencyCode} />
          <RecurringExpenseList
            templates={templates}
            currencyCode={currencyCode}
            onCreate={createTemplate}
            onUpdate={updateTemplate}
            onDelete={deleteTemplate}
          />
        </>
      )}
    </PageShell>
  );
}
