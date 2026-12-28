export type SetupStepId = 'welcome' | 'people' | 'accounts' | 'expenses' | 'goals' | 'disclaimer';

export interface SetupStep {
  id: SetupStepId;
  /** Step name used for progress/announcements. */
  label: string;
  /** Label shown in the Dashboard getting-started checklist, if any. */
  checklistLabel?: string;
}

export const SETUP_STEPS = [
  { id: 'welcome', label: 'Welcome', checklistLabel: 'Profile created' },
  { id: 'people', label: 'People', checklistLabel: 'People configured' },
  { id: 'accounts', label: 'Accounts', checklistLabel: 'Accounts added' },
  { id: 'expenses', label: 'Expenses', checklistLabel: 'Recurring expenses added' },
  { id: 'goals', label: 'Goals' },
  { id: 'disclaimer', label: 'Disclaimer', checklistLabel: 'Disclaimer accepted' },
] as const satisfies readonly SetupStep[];

type ChecklistStep = Extract<(typeof SETUP_STEPS)[number], { checklistLabel: string }>;

export const SETUP_CHECKLIST_STEPS: readonly ChecklistStep[] = SETUP_STEPS.filter(
  (step): step is ChecklistStep => 'checklistLabel' in step,
);
