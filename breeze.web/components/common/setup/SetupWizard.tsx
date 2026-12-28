'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';
import { usePlannerUiState } from '@/features/planning/hooks/usePlannerUiState';
import { usePlannerHydration } from '@/features/planning/hooks/usePlannerHydration';
import {
  getRecurringExpensesMonthlyTotal,
  useRecurringExpenseTemplates,
} from '@/features/recurring/hooks/recurringTemplateServices';
import { formatCurrencyWithCode } from '@/lib/utils';
import AccountsCard from '@/features/planning/components/AccountsCard';
import PeopleCard from '@/features/planning/components/PeopleCard';
import { SETUP_STEPS } from '@/components/common/setup/setupSteps';

export const SetupWizard = () => {
  const {
    isLoaded,
    isSignedIn,
    setupCompleted,
    setupWizardOpen,
    closeSetupWizard,
    updateUserSetup,
    currencyCode,
  } = useCurrentUser();
  const { data: recurringExpenses = [] } = useRecurringExpenseTemplates();
  const [stepIndex, setStepIndex] = useState(0);
  const [acknowledged, setAcknowledged] = useState(false);
  const router = useRouter();
  const { collapsedSections } = usePlannerUiState();
  usePlannerHydration();

  const open = isLoaded && isSignedIn && !setupCompleted && setupWizardOpen;
  const step = SETUP_STEPS[stepIndex];
  const progress = ((stepIndex + 1) / SETUP_STEPS.length) * 100;
  const recurringMonthlyTotal = getRecurringExpensesMonthlyTotal(recurringExpenses);
  const fc = (value: number) => formatCurrencyWithCode(value, currencyCode);

  const next = () => {
    if (stepIndex < SETUP_STEPS.length - 1) {
      setStepIndex((i) => i + 1);
    }
  };

  const back = () => {
    if (stepIndex > 0) {
      setStepIndex((i) => i - 1);
    }
  };

  const resetAndClose = () => {
    setStepIndex(0);
    setAcknowledged(false);
    closeSetupWizard();
  };

  const skip = () => {
    resetAndClose();
  };

  const finish = () => {
    const accepted = acknowledged;
    resetAndClose();
    void updateUserSetup({
      setupCompleted: true,
      disclaimerAccepted: accepted,
    });
  };

  return (
    <Dialog open={open}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <div className="space-y-2 pb-2">
          <Progress value={progress} />
          <p className="text-muted-foreground text-xs">
            Step {stepIndex + 1} of {SETUP_STEPS.length}
          </p>
        </div>

        {step.id === 'welcome' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-2xl">Welcome to Breeze</DialogTitle>
              <DialogDescription>
                Let&apos;s set up your financial picture in a few quick steps. You can adjust
                everything later.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={skip}>
                Skip for now
              </Button>
              <Button onClick={next} className="ml-auto">
                Get Started <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step.id === 'people' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Your Household</DialogTitle>
              <DialogDescription>
                Add the people in your financial plan (spouse, partner, or yourself).
              </DialogDescription>
            </DialogHeader>
            <PeopleCard collapsed={collapsedSections['people']} />
            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={back}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={next}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step.id === 'accounts' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Your Accounts</DialogTitle>
              <DialogDescription>
                Add your financial accounts or link them with Plaid.
              </DialogDescription>
            </DialogHeader>
            <AccountsCard collapsed={collapsedSections['accounts']} />
            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={back}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={next}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step.id === 'expenses' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Recurring Expenses</DialogTitle>
              <DialogDescription>
                Recurring expenses drive your savings rate and FIRE targets. Add or edit them on the
                Recurring Expenses page anytime.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="bg-muted/50 space-y-1 rounded-lg border px-4 py-3">
                <p className="text-lg font-semibold tabular-nums">
                  {fc(recurringMonthlyTotal)}{' '}
                  <span className="text-muted-foreground text-xs font-normal">per month</span>
                </p>
                <p className="text-muted-foreground text-xs">
                  {recurringExpenses.length === 0
                    ? 'No recurring expenses yet'
                    : `${recurringExpenses.length} recurring expense${
                        recurringExpenses.length === 1 ? '' : 's'
                      }`}
                </p>
              </div>
              <Button variant="outline" asChild>
                <Link href="/expenses" onClick={resetAndClose}>
                  Manage Recurring Expenses
                </Link>
              </Button>
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={back}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={next}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step.id === 'goals' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Goals</DialogTitle>
              <DialogDescription>
                Set financial goals and follow the recommended order of operations. You can add
                these later anytime.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={back}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={next}>
                  Skip
                </Button>
                <Button
                  onClick={() => {
                    resetAndClose();
                    router.push('/goals');
                  }}
                >
                  Go to Goals <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {step.id === 'disclaimer' && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>Important Disclaimer</DialogTitle>
              <DialogDescription>
                Breeze provides financial planning tools and estimates for informational purposes
                only. It is not financial advice, and we are not a licensed financial advisor.
                Always consult a qualified professional before making financial decisions.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="setup-disclaimer"
                checked={acknowledged}
                onCheckedChange={(checked) => setAcknowledged(Boolean(checked))}
              />
              <Label htmlFor="setup-disclaimer">I understand this is not financial advice</Label>
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={back}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={finish} disabled={!acknowledged}>
                Finish <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
