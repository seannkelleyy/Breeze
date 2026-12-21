import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  TrendingDown,
  TrendingUp,
  Users,
  Target,
  UserRound,
  Receipt,
  Wallet,
  Calculator,
  Percent,
  KeyRound,
  Mountain,
  Landmark,
  ClipboardList,
} from 'lucide-react';

export type RouteNavItem = {
  label: string;
  to: string;
  title: string;
  icon: LucideIcon;
  /** Reachable without signing in; kept in the nav for signed-out visitors. */
  isPublic?: boolean;
};

export type NavGroup = {
  label: string;
  title: string;
  icon: LucideIcon;
  items: RouteNavItem[];
};

// ── Individual routes (defined once, referenced everywhere) ──

const dashboard: RouteNavItem = {
  label: 'Dashboard',
  to: '/',
  title: 'Dashboard',
  icon: LayoutDashboard,
  isPublic: true,
};
const people: RouteNavItem = {
  label: 'People',
  to: '/people',
  title: 'People',
  icon: UserRound,
};
const accounts: RouteNavItem = {
  label: 'Accounts',
  to: '/accounts',
  title: 'Accounts',
  icon: Users,
};
const expenses: RouteNavItem = {
  label: 'Expenses',
  to: '/expenses',
  title: 'Expenses',
  icon: Receipt,
};
const future: RouteNavItem = {
  label: 'Future',
  to: '/future',
  title: 'Future',
  icon: TrendingUp,
};
const goals: RouteNavItem = {
  label: 'Goals',
  to: '/goals',
  title: 'Goals',
  icon: Target,
};
const budget: RouteNavItem = {
  label: 'Budget',
  to: '/budget',
  title: 'Budget',
  icon: Wallet,
};
const mortgage: RouteNavItem = {
  label: 'Mortgage',
  to: '/mortgage',
  title: 'Mortgage Calculator',
  icon: Calculator,
  isPublic: true,
};
const taxes: RouteNavItem = {
  label: 'Taxes',
  to: '/taxes',
  title: 'Taxes',
  icon: Percent,
};
const debts: RouteNavItem = {
  label: 'Debts',
  to: '/debts',
  title: 'Payoff strategy, order, and timeline',
  icon: TrendingDown,
};
const retirementIncome: RouteNavItem = {
  label: 'Retirement Income',
  to: '/retirement-income',
  title: 'HSA ladder, Roth conversions, and the withdrawal plan',
  icon: KeyRound,
};
const retirementLadder: RouteNavItem = {
  label: 'Ladder Calculator',
  to: '/retirement-ladder',
  title: 'Year-by-year withdrawal ladder with taxes and penalties',
  icon: Mountain,
};
const taxPlanning: RouteNavItem = {
  label: 'Tax Estimator',
  to: '/tax-planning',
  title: 'What-if tax estimate with arbitrary income and itemized deductions',
  icon: ClipboardList,
};

// ── Mobile bottom tab bar: core categories ──

export const routeNavItems: ReadonlyArray<RouteNavItem> = [
  dashboard,
  people,
  accounts,
  expenses,
  future,
  goals,
];

// ── Secondary routes: reached via the mobile "More" menu ──
// Every route must live in `routeNavItems` or `secondaryNavItems` so it is
// reachable on mobile; `navGroups` only controls the desktop dropdowns.

export const secondaryNavItems: ReadonlyArray<RouteNavItem> = [
  budget,
  debts,
  taxes,
  retirementIncome,
  retirementLadder,
  taxPlanning,
  mortgage,
];

// ── Desktop nav bar: standalone links + grouped dropdowns ──

/** Standalone desktop links, in order. */
export const standaloneNavItems: ReadonlyArray<RouteNavItem> = [dashboard, people];

/** Grouped desktop dropdowns, in order. */
export const navGroups: ReadonlyArray<NavGroup> = [
  {
    label: 'Money',
    title: 'Accounts, spending, and budgets',
    icon: Wallet,
    items: [accounts, expenses, budget, debts],
  },
  {
    label: 'Plan',
    title: 'Projections, goals, and taxes',
    icon: TrendingUp,
    items: [future, goals, taxes, mortgage],
  },
  {
    label: 'Retirement',
    title: 'Retirement income, ladders, and tax scenarios',
    icon: Landmark,
    items: [retirementIncome, retirementLadder, taxPlanning],
  },
];

// ── Signed-out visibility ──
// Every page that reads or writes user data is gated by <RequireAuth>; the nav
// mirrors that by keeping only isPublic routes for signed-out visitors.

export const visibleNavItems = (
  items: ReadonlyArray<RouteNavItem>,
  isSignedIn: boolean,
): ReadonlyArray<RouteNavItem> => (isSignedIn ? items : items.filter((item) => item.isPublic));

export const visibleNavGroups = (
  groups: ReadonlyArray<NavGroup>,
  isSignedIn: boolean,
): ReadonlyArray<NavGroup> =>
  groups
    .map((group) => ({ ...group, items: [...visibleNavItems(group.items, isSignedIn)] }))
    .filter((group) => group.items.length > 0);
