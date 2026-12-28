import { graphql } from '@/lib/gql';

export const GET_RECURRING_EXPENSES = graphql(`
  query GetRecurringExpenses {
    recurringExpenses {
      id
      userId
      name
      amount
      recurrenceInterval
      paydayDayOfMonth
      startDate
      endDate
      personId
      createdAt
      updatedAt
    }
  }
`);

export const CREATE_RECURRING_EXPENSE = graphql(`
  mutation CreateRecurringExpense($input: CreateRecurringExpenseInput!) {
    createRecurringExpense(input: $input) {
      id
      userId
      name
      amount
      recurrenceInterval
      paydayDayOfMonth
      startDate
      endDate
      personId
      createdAt
      updatedAt
    }
  }
`);

export const UPDATE_RECURRING_EXPENSE = graphql(`
  mutation UpdateRecurringExpense($input: UpdateRecurringExpenseInput!) {
    updateRecurringExpense(input: $input) {
      id
      userId
      name
      amount
      recurrenceInterval
      paydayDayOfMonth
      startDate
      endDate
      personId
      createdAt
      updatedAt
    }
  }
`);

export const DELETE_RECURRING_EXPENSE = graphql(`
  mutation DeleteRecurringExpense($id: ID!) {
    deleteRecurringExpense(id: $id)
  }
`);
