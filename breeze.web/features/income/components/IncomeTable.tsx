'use client';

import * as React from 'react';

import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import dayjs from 'dayjs';
import { ArrowUpDown } from 'lucide-react';

import { useBudgetContext } from '@/features/budget/providers';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { EmptyState } from '@/components/common/EmptyState';
import { formatCurrencyWithCode } from '@/lib/utils';

import { EditIncomeDialog } from './dialogs/EditIncomeDialog';
import { Income } from '@/features/income/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';

/**
 * IncomeTable component for displaying a list of incomes.
 * @returns {JSX.Element} The IncomeTable component that displays a list of incomes.
 */
export const IncomeTable = () => {
  const { currencyCode } = useCurrentUser();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});
  const { incomes = [] } = useBudgetContext();

  const columns: ColumnDef<Income>[] = [
    {
      accessorKey: 'name',
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Name
            <ArrowUpDown />
          </Button>
        );
      },
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span>{row.original.name}</span>
          {row.original.sourceType === 'RECURRING_TEMPLATE' ? (
            <Badge variant="outline">Template</Badge>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: 'amount',
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Amount
            <ArrowUpDown />
          </Button>
        );
      },
      cell: ({ row }) => {
        const amount = parseFloat(row.getValue('amount'));
        const formatted = formatCurrencyWithCode(amount, currencyCode);
        return <div className="text-left font-medium">{formatted}</div>;
      },
    },
    {
      accessorKey: 'date',
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Date
            <ArrowUpDown />
          </Button>
        );
      },
      cell: ({ row }) => {
        const date = row.getValue('date') as string | number | Date | null | undefined;
        return dayjs(date).format('MMMM D, YYYY');
      },
    },
    {
      id: 'schedule',
      header: 'Schedule',
      cell: () => {
        // Incomes are always one-time in the new schema
        // Recurring income are managed through RecurringIncomeTemplate
        return 'One-time';
      },
    },
  ];

  // Calculate total amount (convert string amounts to numbers)
  const totalAmount = incomes.reduce((sum, income) => sum + (Number(income.amount) || 0), 0);

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: incomes ?? [],
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  return (
    <section title="Incomes" className="w-full">
      <Input
        placeholder="Filter names..."
        value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
          table.getColumn('name')?.setFilterValue(event.target.value)
        }
        className="my-2 w-full"
      />
      <div className="mb-2 flex items-center justify-between">
        <span className="text-muted-foreground text-sm">Total Incomes: {incomes.length}</span>
        <span className="text-sm font-medium">
          Total Amount: {formatCurrencyWithCode(totalAmount, currencyCode)}
        </span>
      </div>
      <section className="max-h-96 overflow-auto rounded-md border" title="Incomes Table">
        <Table className="w-full table-fixed">
          <TableHeader className="w-full">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {row.original.sourceType === 'RECURRING_TEMPLATE' ? (
                        <div className="text-muted-foreground">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </div>
                      ) : (
                        <EditIncomeDialog existingIncome={row.original}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </EditIncomeDialog>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="w-full">
                <TableCell colSpan={columns.length} className="p-0">
                  <EmptyState
                    title={incomes.length ? 'No results' : 'No income yet'}
                    description={
                      incomes.length
                        ? 'Try adjusting your filters.'
                        : 'Add income to start planning your budget.'
                    }
                    className="border-0 py-6"
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>
    </section>
  );
};
