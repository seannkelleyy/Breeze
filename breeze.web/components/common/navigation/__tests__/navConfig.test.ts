import { describe, expect, it } from 'vitest';
import {
  mobileMoreGroups,
  navGroups,
  routeNavItems,
  secondaryNavItems,
  standaloneNavItems,
  visibleMobileMoreGroups,
  visibleNavGroups,
  visibleNavItems,
} from '../navConfig';

const mobileRoutes = [...routeNavItems, ...secondaryNavItems].map((item) => item.to);
const desktopRoutes = [...standaloneNavItems, ...navGroups.flatMap((group) => group.items)].map(
  (item) => item.to,
);
const groupedRoutes = navGroups.flatMap((group) => group.items).map((item) => item.to);
const moreRoutes = mobileMoreGroups.flatMap((group) => group.items).map((item) => item.to);

describe('navConfig', () => {
  it('makes every route reachable on mobile', () => {
    for (const group of navGroups) {
      for (const item of group.items) {
        expect(mobileRoutes).toContain(item.to);
      }
    }
  });

  it('keeps the mobile bottom bar to a maximum of four tabs', () => {
    expect(routeNavItems.length).toBeLessThanOrEqual(4);
  });

  it('derives the flat mobile secondary list from the More groups', () => {
    expect(moreRoutes).toEqual(secondaryNavItems.map((item) => item.to));
  });

  it('makes every mobile route reachable on desktop', () => {
    expect(new Set(desktopRoutes)).toEqual(new Set(mobileRoutes));
  });

  it('does not duplicate a route in mobile or desktop navs', () => {
    expect(new Set(mobileRoutes).size).toBe(mobileRoutes.length);
    expect(new Set(desktopRoutes).size).toBe(desktopRoutes.length);
    expect(new Set(groupedRoutes).size).toBe(groupedRoutes.length);
  });

  it('keeps only public routes visible when signed out', () => {
    const mobilePublic = visibleNavItems([...routeNavItems, ...secondaryNavItems], false).map(
      (item) => item.to,
    );
    expect(mobilePublic.sort()).toEqual(['/', '/mortgage']);

    const desktopPublic = visibleNavGroups(navGroups, false);
    expect(desktopPublic.flatMap((group) => group.items.map((item) => item.to))).toEqual([
      '/mortgage',
    ]);

    const morePublic = visibleMobileMoreGroups(mobileMoreGroups, false);
    expect(morePublic.flatMap((group) => group.items.map((item) => item.to))).toEqual([
      '/mortgage',
    ]);
  });

  it('returns all routes when signed in', () => {
    expect(visibleNavItems(secondaryNavItems, true)).toHaveLength(secondaryNavItems.length);
    expect(visibleNavGroups(navGroups, true)).toHaveLength(navGroups.length);
    expect(visibleMobileMoreGroups(mobileMoreGroups, true)).toHaveLength(mobileMoreGroups.length);
  });

  it('uses each route page heading as the link title', () => {
    const allItems = [...routeNavItems, ...secondaryNavItems];
    const pageTitles: Record<string, string> = {
      '/': 'Dashboard',
      '/people': 'People',
      '/accounts': 'Accounts',
      '/expenses': 'Recurring Expenses',
      '/future': 'FIRE & Retirement Planner',
      '/goals': 'Goals',
      '/budget': 'Budget',
      '/mortgage': 'Mortgage Calculator',
      '/taxes': 'Taxes',
      '/debts': 'Debt Payoff',
      '/retirement-income': 'Retirement Income',
      '/retirement-ladder': 'Retirement Ladder Calculator',
      '/tax-planning': 'Tax Estimator',
    };

    for (const item of allItems) {
      expect(item.title).toBe(pageTitles[item.to]);
    }
  });
});
