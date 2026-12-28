'use client';
import { useState } from 'react';
import { Receipt, Pencil, Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { SectionHeading } from '@/components/common/SectionHeading';
import { RecurringExpenseTemplate } from '@/features/recurring/hooks/recurringTemplateServices';
import { getNextOccurrence } from '@/features/recurring/lib/nextOccurrence';
import { formatDate } from '@/lib/dates';
import { formatCurrencyWithCode } from '@/lib/utils';
import { RecurringExpenseFormDialog } from './RecurringExpenseFormDialog';

const INTERVAL_LABELS: Record<string, string> = {
  WEEKLY: 'Weekly',
  BIWEEKLY: 'Biweekly',
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  YEARLY: 'Yearly',
};

interface RecurringExpenseListProps {
  templates: RecurringExpenseTemplate[];
  currencyCode: string;
  onCreate: (
    template: Omit<RecurringExpenseTemplate, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
  onUpdate: (template: RecurringExpenseTemplate) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function RecurringExpenseList({
  templates,
  currencyCode,
  onCreate,
  onUpdate,
  onDelete,
}: RecurringExpenseListProps) {
  const [editing, setEditing] = useState<RecurringExpenseTemplate | null>(null);
  const [deleting, setDeleting] = useState<RecurringExpenseTemplate | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const fc = (v: number) => formatCurrencyWithCode(v, currencyCode);

  const handleCreate = async (
    template: Omit<RecurringExpenseTemplate, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  ) => {
    await onCreate(template);
  };

  const handleUpdate = async (
    template: Omit<RecurringExpenseTemplate, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (editing) {
      await onUpdate({ ...editing, ...template });
      setEditing(null);
    }
  };

  return (
    <>
      <SectionHeading
        title={`All Recurring Expenses · ${templates.length}`}
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-1 size-4" /> Add Recurring Expense
          </Button>
        }
      />

      {templates.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No recurring expenses yet"
          description="Add a recurring expense to include it in your monthly budget."
        />
      ) : (
        <div className="grid gap-3">
          {templates.map((t) => {
            const next = getNextOccurrence(t);
            return (
              <div
                key={t.id}
                className="bg-muted/30 hover:bg-muted/50 flex items-center gap-4 rounded-lg border px-4 py-3 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{t.name}</span>
                    <Badge variant="secondary" className="shrink-0 text-xs">
                      {INTERVAL_LABELS[t.recurrenceInterval] ?? t.recurrenceInterval}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    Next: {next ? formatDate(next) : 'Ended'}
                    {t.endDate && ` · Ends ${formatDate(t.endDate)}`}
                  </p>
                </div>
                <span className="text-foreground shrink-0 text-sm font-semibold">
                  {fc(Number(t.amount))}
                </span>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 cursor-pointer"
                    onClick={() => {
                      setEditing(t);
                      setFormOpen(true);
                    }}
                    aria-label={`Edit ${t.name}`}
                    title="Edit"
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive size-8 cursor-pointer"
                    onClick={() => setDeleting(t)}
                    aria-label={`Delete ${t.name}`}
                    title="Delete"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {formOpen && (
        <RecurringExpenseFormDialog
          key={editing?.id ?? 'new'}
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditing(null);
          }}
          onSave={editing ? handleUpdate : handleCreate}
          initial={editing ?? undefined}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete Recurring Expense"
        description={`Are you sure you want to delete "${deleting?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleting) {
            await onDelete(deleting.id);
            setDeleting(null);
          }
        }}
      />
    </>
  );
}
