'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useBudgetContext } from '@/features/budget/providers/index';
import { IncomeInput, IncomeFormData, incomeFormSchema } from '@/features/income/types';
import { BreezeFormDialog } from '@/components/common/form/BreezeFormDialog';
import { FormInputField } from '@/components/common/form/FormInputField';
import { Button } from '@/components/ui/button';
import { usePostIncome } from '@/features/income/hooks/index';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { todayISO } from '@/lib/dates';

/**
 * Component for creating a new income.
 * @returns {JSX.Element} The CreateIncomeDialog component.
 */
export const CreateIncomeDialog = () => {
  const { userId } = useCurrentUser();
  const { budget, refetchIncomes, refetchBudget } = useBudgetContext();

  const form = useForm<IncomeFormData>({
    resolver: zodResolver(incomeFormSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      amount: '',
      date: todayISO(),
    },
  });

  const postMutation = usePostIncome({
    onSettled: () => {
      refetchIncomes();
      refetchBudget();
    },
  });

  const onSubmit = async (values: IncomeFormData) => {
    if (!userId || !budget?.id) return;
    const income: IncomeInput = {
      name: values.name,
      amount: values.amount,
      date: values.date,
    };
    await postMutation.mutateAsync({
      budgetId: budget!.id,
      income,
    });
  };

  const dialogTrigger = <Button variant="outline">Add Income</Button>;

  const inputFields = (
    <>
      <FormInputField form={form} name="name" label="Name" placeholder="e.g., Paycheck" />
      <FormInputField form={form} name="amount" label="Amount" type="number" placeholder="0.00" />
      <FormInputField form={form} name="date" label="Date" type="date" placeholder="YYYY-MM-DD" />
    </>
  );

  return (
    <BreezeFormDialog
      dialogTrigger={dialogTrigger}
      title="Create Income"
      itemType="Income"
      description="Add a new income entry."
      form={form}
      onSubmit={onSubmit}
      inputFields={inputFields}
    />
  );
};
