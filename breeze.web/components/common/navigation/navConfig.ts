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
  /** Concise visible text in the desktop/mobile navigation. */
  label: string;
  to: string;
  /** Full page heading, matching the route's PageHeader; shown as the link tooltip. */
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
  label: 'Recurring Expenses',
  to: '/expenses',
  title: 'Recurring Expenses',
  icon: Receipt,
};
const future: RouteNavItem = {
  label: 'Future',
  to: '/future',
  title: 'FIRE & Retirement Planner',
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
  title: 'Debt Payoff',
  icon: TrendingDown,
};
const retirementIncome: RouteNavItem = {
  label: 'Retirement Income',
  to: '/retirement-income',
  title: 'Retirement Income',
  icon: KeyRound,
};
const retirementLadder: RouteNavItem = {
  label: 'Ladder Calculator',
  to: '/retirement-ladder',
  title: 'Retirement Ladder Calculator',
  icon: Mountain,
};
const taxPlanning: RouteNavItem = {
  label: 'Tax Estimator',
  to: '/tax-planning',
  title: 'Tax Estimator',
  icon: ClipboardList,
};

// ── Mobile bottom tab bar: four core destinations + More ──
// Keep this list small — five slots fit comfortably on the narrowest phones.

export const routeNavItems: ReadonlyArray<RouteNavItem> = [dashboard, accounts, budget, future];

export type MobileMoreGroup = {
  label: string;
  items: RouteNavItem[];
};

// ── Secondary routes: reached via the mobile "More" menu, grouped ──
// Every route must live in `routeNavItems` or `mobileMoreGroups` so it is
// reachable on mobile; `navGroups` only controls the desktop dropdowns.

export const mobileMoreGroups: ReadonlyArray<MobileMoreGroup> = [
  {
    label: 'Household',
    items: [people, expenses, goals],
  },
  {
    label: 'Money & taxes',
    items: [debts, taxes, taxPlanning],
  },
  {
    label: 'Retirement & tools',
    items: [retirementIncome, retirementLadder, mortgage],
  },
];

export const secondaryNavItems: ReadonlyArray<RouteNavItem> = mobileMoreGroups.flatMap(
  (group) => group.items,
);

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

export const visibleMobileMoreGroups = (
  groups: ReadonlyArray<MobileMoreGroup>,
  isSignedIn: boolean,
): ReadonlyArray<MobileMoreGroup> =>
  groups
    .map((group) => ({ ...group, items: [...visibleNavItems(group.items, isSignedIn)] }))
    .filter((group) => group.items.length > 0);
