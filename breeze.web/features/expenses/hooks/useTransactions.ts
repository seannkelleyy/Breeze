'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { toISODate, todayISO } from '@/lib/dates';
import useGraphql from '@/lib/services/useGraphql';
import {
  ASSIGN_TRANSACTION_CATEGORY,
  DELETE_TRANSACTION,
  GET_TRANSACTIONS,
} from '@/features/planning/planning.operations';
import type { TransactionsQuery } from '@/lib/gql/graphql';

/** Raw API shape, derived from the generated document. */
type TransactionDto = TransactionsQuery['transactions'][number];

export interface BankTransaction {
  id: string;
  plaidAccountId: string | null;
  plaidTransactionId: string | null;
  /** YYYY-MM-DD */
  date: string;
  /** Positive = money out (spend), negative = money in. */
  amount: number;
  name: string;
  expenseCategoryId: string | null;
  pending: boolean;
}

const mapTransaction = (t: TransactionDto): BankTransaction => ({
  id: t.id,
  plaidAccountId: t.plaidAccountId,
  plaidTransactionId: t.plaidTransactionId,
  date: t.date,
  amount: Number(t.amount) || 0,
  name: t.name,
  expenseCategoryId: t.expenseCategoryId,
  pending: t.pending,
});

export const useTransactions = (months = 6) => {
  const { userId } = useCurrentUser();
  const { request } = useGraphql();
  const queryClient = useQueryClient();
  const queryKey = ['transactions', userId, months];

  const now = new Date();
  const toDate = todayISO();
  const fromDate = toISODate(new Date(now.getFullYear(), now.getMonth() - months, now.getDate()));

  const { data, isLoading, isError } = useQuery<BankTransaction[]>({
    queryKey,
    enabled: Boolean(userId),
    queryFn: async () => {
      const response = await request(GET_TRANSACTIONS, { fromDate, toDate });
      return (response.transactions ?? []).map(mapTransaction);
    },
  });

  const assignCategory = useMutation({
    mutationFn: async ({ id, categoryId }: { id: string; categoryId: string | null }) => {
      const response = await request(ASSIGN_TRANSACTION_CATEGORY, {
        id,
        expenseCategoryId: categoryId,
      });
      queryClient.setQueryData<BankTransaction[]>(queryKey, (prev = []) =>
        prev.map((t) =>
          t.id === response.assignTransactionCategory.id
            ? { ...t, expenseCategoryId: response.assignTransactionCategory.expenseCategoryId }
            : t,
        ),
      );
    },
  });

  const removeTransaction = useMutation({
    mutationFn: async (id: string) => {
      await request(DELETE_TRANSACTION, { id });
      queryClient.setQueryData<BankTransaction[]>(queryKey, (prev = []) =>
        prev.filter((t) => t.id !== id),
      );
    },
  });

  return {
    transactions: data ?? [],
    isLoading,
    isError,
    assignCategory,
    removeTransaction,
  };
};
