'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { useDashboardSummary } from './_hooks/useDashboardSummary';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoader } from '@/components/common/PageLoader';
import { PageShell } from '@/components/common/PageShell';
import { Progress } from '@/components/ui/progress';
import { SignUpButton } from '@clerk/react';
import BreezeAuthButton from '@/components/common/auth/BreezeAuthButton';
import { AccountLoadError } from '@/components/common/auth/AccountLoadError';
import { formatCurrencyWithCode, cn } from '@/lib/utils';
import {
  LayoutDashboard,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  CheckCircle2,
  Circle,
  ChevronDown,
  LinkIcon,
  type LucideIcon,
} from 'lucide-react';
import { NetWorthHistoryCard } from '@/components/common/NetWorthHistoryCard';
import { useConnectionsDialog } from '@/components/common/connections/ConnectionsDialogProvider';
import { useRecurringExpenseTemplates } from '@/features/recurring/hooks/recurringTemplateServices';
import { SETUP_CHECKLIST_STEPS } from '@/components/common/setup/setupSteps';
import type { DashboardTypeBreakdown } from './_hooks/useDashboardSummary';

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <DashboardContent />
    </Suspense>
  );
}

interface ExpandableBreakdownCardProps {
  id: string;
  label: string;
  icon: LucideIcon;
  iconClassName: string;
  value: string;
  hint: string;
  expanded: boolean;
  onToggle: () => void;
  breakdown: DashboardTypeBreakdown[];
  emptyLabel: string;
  formatValue: (value: number) => string;
}

function ExpandableBreakdownCard({
  id,
  label,
  icon: Icon,
  iconClassName,
  value,
  hint,
  expanded,
  onToggle,
  breakdown,
  emptyLabel,
  formatValue,
}: ExpandableBreakdownCardProps) {
  return (
    <Card
      className={cn(
        'hover:bg-accent/40 focus-within:ring-ring transition-colors focus-within:ring-2',
        expanded && 'ring-primary/40',
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={id}
        className="w-full cursor-pointer text-left outline-none"
      >
        <CardHeader>
          <CardDescription className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Icon className={cn('size-4', iconClassName)} />
              {label}
            </span>
            <ChevronDown
              className={cn('size-4 shrink-0 transition-transform', expanded && 'rotate-180')}
              aria-hidden
            />
          </CardDescription>
          <CardTitle className="text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </CardTitle>
        </CardHeader>
        {!expanded && (
          <CardContent>
            <p className="text-muted-foreground text-sm">{hint}</p>
          </CardContent>
        )}
      </button>
      {expanded ? (
        <CardContent id={id} className="space-y-2">
          {breakdown.length === 0 ? (
            <p className="text-muted-foreground text-sm">{emptyLabel}</p>
          ) : (
            breakdown.map((item) => (
              <div key={item.type} className="flex justify-between gap-2 text-sm">
                <span className="text-muted-foreground truncate">{item.label}</span>
                <span className="tabular-nums">{formatValue(item.amount)}</span>
              </div>
            ))
          )}
        </CardContent>
      ) : null}
    </Card>
  );
}

function DashboardContent() {
  const {
    userId,
    isSignedIn,
    isLoaded,
    setupCompleted,
    openSetupWizard,
    disclaimerAccepted,
    currencyCode,
    accountError,
    retryAccountLoad,
  } = useCurrentUser();
  const { openConnections } = useConnectionsDialog();
  const { data } = useDashboardSummary();
  const { data: recurringExpenses = [] } = useRecurringExpenseTemplates();

  const fc = (value: number) =>
    formatCurrencyWithCode(value, currencyCode, { maximumFractionDigits: 0 });

  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  if (!isSignedIn || !isLoaded) {
    return (
      <section className="flex min-h-svh w-full flex-col items-center justify-center">
        <div className="flex h-full flex-col items-center justify-center gap-2">
          <h1 className="w-full text-left text-5xl font-medium">Breeze</h1>
          <p className="w-full text-center">The personal financial planner</p>
          <div className="flex flex-col gap-2">
            <BreezeAuthButton />
            <p className="mt-4 w-full text-center text-sm">Don&apos;t have an account?</p>
            <SignUpButton>
              <Button className="w-min self-center">Sign Up</Button>
            </SignUpButton>
          </div>
        </div>
      </section>
    );
  }

  if (accountError) {
    return <AccountLoadError message={accountError} onRetry={retryAccountLoad} />;
  }

  const setupStepDone = {
    welcome: true,
    people: (data?.peopleCount ?? 0) > 0,
    accounts: (data?.assetCount ?? 0) + (data?.liabilityCount ?? 0) > 0,
    expenses: recurringExpenses.length > 0,
    disclaimer: disclaimerAccepted,
  };
  const setupSteps = SETUP_CHECKLIST_STEPS.map((step) => ({
    id: step.id,
    label: step.checklistLabel,
    done: setupStepDone[step.id],
  }));
  const completedSetupSteps = setupSteps.filter((s) => s.done).length;

  const toggleCard = (card: string) => {
    setExpandedCard((prev) => (prev === card ? null : card));
  };

  return (
    <PageShell>
      <PageHeader icon={LayoutDashboard} title="Dashboard" />

      <Card>
        <CardHeader>
          <CardDescription>Net Worth</CardDescription>
          <CardTitle
            className={cn(
              'text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl',
              data && data.netWorth < 0 && 'text-destructive',
            )}
          >
            {data ? fc(data.netWorth) : '—'}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            {data ? (
              <>
                {data.assetCount}{' '}
                <Link
                  href="/accounts"
                  className="text-foreground underline underline-offset-2 hover:no-underline"
                >
                  assets
                </Link>
                {' · '}
                {data.liabilityCount}{' '}
                <Link
                  href="/accounts"
                  className="text-foreground underline underline-offset-2 hover:no-underline"
                >
                  liabilities
                </Link>
              </>
            ) : (
              'Loading…'
            )}
          </p>
          <Button variant="ghost" size="sm" onClick={openConnections}>
            <LinkIcon className="size-4" />
            Connect accounts
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ExpandableBreakdownCard
          id="dashboard-assets-breakdown"
          label="Total Assets"
          icon={ArrowUpRight}
          iconClassName="text-success"
          value={data ? fc(data.totalAssets) : '—'}
          hint={data ? `Across ${data.assetsByType.length} types` : 'Loading…'}
          expanded={expandedCard === 'assets'}
          onToggle={() => toggleCard('assets')}
          breakdown={data?.assetsByType ?? []}
          emptyLabel="No assets yet."
          formatValue={fc}
        />

        <ExpandableBreakdownCard
          id="dashboard-liabilities-breakdown"
          label="Total Liabilities"
          icon={ArrowDownRight}
          iconClassName="text-destructive"
          value={data ? fc(data.totalLiabilities) : '—'}
          hint={data ? `Across ${data.liabilitiesByType.length} types` : 'Loading…'}
          expanded={expandedCard === 'liabilities'}
          onToggle={() => toggleCard('liabilities')}
          breakdown={data?.liabilitiesByType ?? []}
          emptyLabel="No liabilities yet."
          formatValue={fc}
        />
      </div>

      <NetWorthHistoryCard
        userId={userId}
        currencyCode={currencyCode}
        accounts={[
          ...(data?.assets ?? []).map((a) => ({ ...a, kind: 'ASSET' as const })),
          ...(data?.liabilities ?? []).map((l) => ({ ...l, kind: 'LIABILITY' as const })),
        ]}
      />

      {!setupCompleted && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Getting Started</CardTitle>
              <CardDescription>Complete setup to unlock full planning.</CardDescription>
            </div>
            <Button size="sm" onClick={openSetupWizard}>
              Continue setup
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={(completedSetupSteps / setupSteps.length) * 100} />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {setupSteps.map((step) => (
                <div key={step.id} className="flex items-center gap-2">
                  {step.done ? (
                    <CheckCircle2 className="text-success size-4 shrink-0" />
                  ) : (
                    <Circle className="text-muted-foreground size-4 shrink-0" />
                  )}
                  <span
                    className={step.done ? 'text-muted-foreground text-xs line-through' : 'text-xs'}
                  >
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {data && data.totalSteps > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Financial Order of Operations</CardTitle>
                <CardDescription>
                  {data.completedSteps} of {data.totalSteps} steps complete
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/goals">View all</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress
                value={data.totalSteps > 0 ? (data.completedSteps / data.totalSteps) * 100 : 0}
              />
              <div className="space-y-2">
                {data.footSteps.slice(0, 5).map((step) => (
                  <div key={step.id} className="flex items-center gap-2">
                    {step.isCompleted ? (
                      <CheckCircle2 className="text-success size-4 shrink-0" />
                    ) : (
                      <Circle className="text-muted-foreground size-4 shrink-0" />
                    )}
                    <span
                      className={
                        step.isCompleted ? 'text-muted-foreground text-xs line-through' : 'text-xs'
                      }
                    >
                      {step.description}
                    </span>
                  </div>
                ))}
              </div>
              {data.totalSteps > 5 && (
                <p className="text-muted-foreground text-xs">+{data.totalSteps - 5} more steps</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Goals</CardTitle>
                <CardDescription>
                  {data.completedGoals} of {data.totalGoals} goals complete
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/goals">View all</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {data.regularGoals.length === 0 ? (
                <EmptyState
                  icon={Target}
                  title="No goals yet"
                  description="Add a financial goal to track progress."
                  action={
                    <Button size="sm" asChild>
                      <Link href="/goals">Add goal</Link>
                    </Button>
                  }
                  className="border-0 py-4"
                />
              ) : (
                <div className="space-y-2">
                  {data.regularGoals.slice(0, 5).map((goal) => (
                    <div key={goal.id} className="flex items-center gap-2">
                      {goal.isCompleted ? (
                        <CheckCircle2 className="text-success size-4 shrink-0" />
                      ) : (
                        <Circle className="text-muted-foreground size-4 shrink-0" />
                      )}
                      <span
                        className={
                          goal.isCompleted
                            ? 'text-muted-foreground text-xs line-through'
                            : 'text-xs'
                        }
                      >
                        {goal.description}
                      </span>
                    </div>
                  ))}
                  {data.totalGoals > 5 && (
                    <p className="text-muted-foreground text-xs">
                      +{data.totalGoals - 5} more goals
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PageShell>
  );
}
