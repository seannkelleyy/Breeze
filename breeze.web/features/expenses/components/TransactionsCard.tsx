'use client';
import { useState } from 'react';
import { Landmark, Trash2 } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { CardLoader } from '@/components/common/CardLoader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { useConnectionsDialog } from '@/components/common/connections/ConnectionsDialogProvider';
import { useTransactions } from '@/features/expenses/hooks/useTransactions';

import { cn, formatCurrencyWithCode } from '@/lib/utils';
import { useTransactionCategories } from '@/features/expenses/hooks/useTransactionCategories';

interface TransactionsCardProps {
  currencyCode: string;
}

/**
 * Bank transactions synced from Plaid. Assign each to one of the current
 * budget's spending categories — the classic budget-app flow of pulling
 * transactions from accounts and filing them under monthly spending.
 */
export function TransactionsCard({ currencyCode }: TransactionsCardProps) {
  const fc = (v: number) => formatCurrencyWithCode(v, currencyCode);
  const { transactions, isLoading, assignCategory, removeTransaction } = useTransactions();
  const { data: categories } = useTransactionCategories();
  const { openConnections } = useConnectionsDialog();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const categorizedCount = transactions.filter((t) => t.expenseCategoryId).length;

  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="text-muted-foreground h-4 w-4" />
            <div>
              <CardTitle className="text-sm font-medium">Bank Transactions</CardTitle>
              <CardDescription className="text-xs">
                {categorizedCount} of {transactions.length} assigned to a spending category · last 6
                months
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <CardLoader label="Loading transactions…" />
        ) : sorted.length === 0 ? (
          <EmptyState
            icon={Landmark}
            title="No transactions yet"
            description="Connect your bank accounts to sync balances and transactions automatically."
            action={
              <Button variant="outline" size="sm" onClick={openConnections}>
                Bank Connections
              </Button>
            }
            className="py-6"
          />
        ) : (
          sorted.map((t) => (
            <div
              key={t.id}
              className={cn(
                'flex flex-wrap items-center gap-2 rounded-md border px-3 py-2',
                t.pending && 'opacity-70',
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{t.name || 'Unknown'}</span>
                  {t.pending && (
                    <Badge variant="outline" className="text-xs">
                      Pending
                    </Badge>
                  )}
                  {t.plaidTransactionId === null && (
                    <Badge variant="secondary" className="text-xs">
                      Manual
                    </Badge>
                  )}
                </div>
                <span className="text-muted-foreground text-xs">{t.date}</span>
              </div>
              <span
                className={cn(
                  'text-sm font-semibold',
                  t.amount < 0 ? 'text-success' : 'text-foreground',
                )}
              >
                {t.amount < 0 ? '+' : ''}
                {fc(Math.abs(t.amount))}
              </span>
              <Select
                value={t.expenseCategoryId ?? 'none'}
                onValueChange={(v) =>
                  assignCategory.mutate({ id: t.id, categoryId: v === 'none' ? null : v })
                }
              >
                <SelectTrigger className="h-8 w-44 text-xs">
                  <SelectValue placeholder="Assign category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Uncategorized</SelectItem>
                  {(categories ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive size-7 cursor-pointer"
                onClick={() => setDeletingId(t.id)}
                aria-label={`Delete transaction ${t.name || 'Unknown'}`}
                title="Delete"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))
        )}
      </CardContent>

      <ConfirmDialog
        open={deletingId !== null}
        onOpenChange={(open) => !open && setDeletingId(null)}
        title="Delete Transaction"
        description="Remove this transaction? Bank-synced transactions will reappear on the next sync."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingId) removeTransaction.mutate(deletingId);
          setDeletingId(null);
        }}
      />
    </Card>
  );
}
