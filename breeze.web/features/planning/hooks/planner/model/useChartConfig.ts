import type { ChartConfig } from '@/components/ui/chart';
import { accountLineColorAt, plannerChartConfig } from '../../../lib/plannerMath';
import type { PlannerAccount } from '../../../types/account';

export function useChartConfig(accounts: PlannerAccount[]): ChartConfig {
  const entries = Object.fromEntries(
    accounts.map((a, i) => [`account-${i}`, { label: a.name, color: accountLineColorAt(i) }]),
  );
  return { ...plannerChartConfig, ...entries } satisfies ChartConfig;
}
