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
import { formatCurrencyWithCode } from '@/lib/utils';
import {
  LayoutDashboard,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  Target,
  CheckCircle2,
  Circle,
  ListChecks,
  Home,
  LinkIcon,
} from 'lucide-react';
import { NetWorthHistoryCard } from '@/components/common/NetWorthHistoryCard';
import { useConnectionsDialog } from '@/components/common/connections/ConnectionsDialogProvider';

const quickLinks = [
  {
    label: 'Future',
    href: '/future',
    icon: TrendingUp,
    description: 'Track your path to financial independence.',
  },
  {
    label: 'Accounts',
    href: '/accounts',
    icon: Users,
    description: 'Configure your household members and financial accounts.',
  },
  {
    label: 'Goals',
    href: '/goals',
    icon: Target,
    description: 'Plan, prioritize, and track your financial goals.',
  },
  {
    label: 'Budget',
    href: '/budget',
    icon: Wallet,
    description: 'Monthly budgeting, categories, and expenses.',
  },
  {
    label: 'Mortgage Calculator',
    href: '/mortgage',
    icon: Home,
    description: 'Analyze amortization, refinance choices, and extra payment strategies.',
  },
];

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardContent() {
  const {
    userId,
    isSignedIn,
    isLoaded,
    user,
    setupCompleted,
    monthlyExpenses,
    disclaimerAccepted,
    currencyCode,
    accountError,
    retryAccountLoad,
  } = useCurrentUser();
  const { openConnections } = useConnectionsDialog();
  const { data } = useDashboardSummary();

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

  const setupSteps = [
    { label: 'Profile created', done: setupCompleted },
    { label: 'People configured', done: setupCompleted },
    { label: 'Accounts added', done: setupCompleted },
    { label: 'Monthly expenses set', done: (monthlyExpenses ?? 0) > 0 },
    { label: 'Disclaimer accepted', done: disclaimerAccepted },
  ];
  const completedSetupSteps = setupSteps.filter((s) => s.done).length;

  const toggleCard = (card: string) => {
    setExpandedCard((prev) => (prev === card ? null : card));
  };

  return (
    <PageShell>
      <PageHeader
        icon={LayoutDashboard}
        title={`Welcome, ${user?.firstName ?? 'there'}`}
        subtitle="Here's your financial overview."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net Worth</CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {data ? fc(data.netWorth) : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent>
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
                  , {data.liabilityCount}{' '}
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
          </CardContent>
        </Card>

        <Card
          className="hover:bg-accent/50 cursor-pointer transition-colors"
          onClick={() => toggleCard('assets')}
        >
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <ArrowUpRight className="text-success size-4" />
              Total Assets
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {data ? fc(data.totalAssets) : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expandedCard === 'assets' && data ? (
              <div className="space-y-1">
                {Object.entries(data.assetsByType).map(([type, amount]) => (
                  <div key={type} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{type.replace(/-/g, ' ')}</span>
                    <span>{fc(amount as number)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                {data ? `Across ${Object.keys(data.assetsByType).length} types` : 'Loading…'}
              </p>
            )}
          </CardContent>
        </Card>

        <Card
          className="hover:bg-accent/50 cursor-pointer transition-colors"
          onClick={() => toggleCard('liabilities')}
        >
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1">
              <ArrowDownRight className="text-destructive size-4" />
              Total Liabilities
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {data ? fc(data.totalLiabilities) : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expandedCard === 'liabilities' && data ? (
              <div className="space-y-1">
                {Object.entries(data.liabilitiesByType).map(([type, amount]) => (
                  <div key={type} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{type.replace(/-/g, ' ')}</span>
                    <span>{fc(amount as number)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                {data ? `Across ${Object.keys(data.liabilitiesByType).length} types` : 'Loading…'}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <NetWorthHistoryCard
        userId={userId}
        currencyCode={currencyCode}
        accounts={[
          ...(data?.assets ?? []).map((a) => ({ ...a, kind: 'ASSET' as const })),
          ...(data?.liabilities ?? []).map((l) => ({ ...l, kind: 'LIABILITY' as const })),
        ]}
      />

      {/* Setup Progress */}
      {!setupCompleted && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-lg font-semibold">Getting Started</CardTitle>
              <CardDescription>Complete your setup to unlock full planning.</CardDescription>
            </div>
            <Link href="/future">
              <Button variant="outline" size="sm">
                Continue Setup
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            <Progress value={(completedSetupSteps / setupSteps.length) * 100} />
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-5">
              {setupSteps.map((step) => (
                <div key={step.label} className="flex items-center gap-2">
                  {step.done ? (
                    <CheckCircle2 className="text-success h-4 w-4 shrink-0" />
                  ) : (
                    <Circle className="text-muted-foreground h-4 w-4 shrink-0" />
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

      {/* FOO Progress + Goals */}
      {data && data.totalSteps > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div className="flex items-center gap-2">
                <ListChecks className="text-muted-foreground h-4 w-4" />
                <div>
                  <CardTitle className="text-sm font-medium">
                    Financial Order of Operations
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {data.completedSteps} of {data.totalSteps} steps complete
                  </CardDescription>
                </div>
              </div>
              <Link href="/goals">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <Progress
                value={data.totalSteps > 0 ? (data.completedSteps / data.totalSteps) * 100 : 0}
                className="mb-3"
              />
              {data.footSteps.slice(0, 5).map((step) => (
                <div key={step.id} className="flex items-center gap-2 py-0.5">
                  {step.isCompleted ? (
                    <CheckCircle2 className="text-success h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Circle className="text-muted-foreground h-3.5 w-3.5 shrink-0" />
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
              {data.totalSteps > 5 && (
                <p className="text-muted-foreground pt-1 text-xs">
                  +{data.totalSteps - 5} more steps
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div>
                <CardTitle className="text-sm font-medium">Goals</CardTitle>
                <CardDescription className="text-xs">
                  {data.completedGoals} of {data.totalGoals} goals complete
                </CardDescription>
              </div>
              <Link href="/goals">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {data.regularGoals.length === 0 ? (
                <EmptyState
                  icon={Target}
                  title="No goals yet"
                  description="Add a financial goal to track progress."
                  action={
                    <Link href="/goals">
                      <Button variant="outline" size="sm">
                        Add Goal
                      </Button>
                    </Link>
                  }
                  className="border-0 py-4"
                />
              ) : (
                <div className="space-y-1">
                  {data.regularGoals.slice(0, 5).map((goal) => (
                    <div key={goal.id} className="flex items-center gap-2 py-0.5">
                      {goal.isCompleted ? (
                        <CheckCircle2 className="text-success h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Circle className="text-muted-foreground h-3.5 w-3.5 shrink-0" />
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
                    <p className="text-muted-foreground pt-1 text-xs">
                      +{data.totalGoals - 5} more goals
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {quickLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="hover:bg-accent h-full transition-colors">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                    <link.icon className="size-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{link.label}</CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>{link.description}</CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
        <button type="button" onClick={openConnections} className="cursor-pointer text-left">
          <Card className="hover:bg-accent h-full transition-colors">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                  <LinkIcon className="size-5" />
                </div>
                <div>
                  <CardTitle className="text-lg">Plaid Connections</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Connect bank accounts and sync balances automatically.
              </CardDescription>
            </CardContent>
          </Card>
        </button>
      </div>
    </PageShell>
  );
}
