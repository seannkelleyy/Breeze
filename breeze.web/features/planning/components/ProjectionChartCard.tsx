import type { ReactNode } from 'react';
import { useState } from 'react';

import { isCombinedAssetType, isLiabilityAccountType } from '../lib/config';
import { accountLineColorAt, plannerSeriesColors } from '../lib/plannerMath';
import type { AccountType } from '../types/account';
import type { ProjectionRow } from '../types/projection';

import { Line, ReferenceLine } from 'recharts';

import { Button } from '@/components/ui/button';
import { HelpDisclosure } from '@/components/common/HelpDisclosure';
import { RangeSlider } from '@/components/common/RangeSlider';
import { formatCurrencyWithCode } from '@/lib/utils';
import BreezeLineChart from '../../../components/common/charts/BreezeLineChart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ChartConfig } from '@/components/ui/chart';
import { useCurrentUser } from '@/lib/providers/CurrentUserProvider';

const AGGREGATE_SERIES = new Set(['totalBalance', 'investable', 'property']);

type ProjectionChartCardProps = {
  collapsed: boolean;
  toggleControl: ReactNode;
  currentAge: number;
  targetAge: number;
  chartConfig: ChartConfig;
  projectionRows: ProjectionRow[];
  accounts: Array<{ id: string; name: string; accountType: string }>;
  projectionEndAge: number;
  setProjectionEndAge: (age: number) => void;
  retirementAge: number;
  setRetirementAge: (age: number) => void;
  marketAdjustment: number;
  setMarketAdjustment: (adjustment: number) => void;
  portfolioAverageRates: {
    all: number | null;
    investable: number | null;
    property: number | null;
  };
};

const ProjectionChartCard = ({
  collapsed,
  toggleControl,
  currentAge,
  targetAge,
  chartConfig,
  projectionRows,
  accounts,
  projectionEndAge,
  setProjectionEndAge,
  retirementAge,
  setRetirementAge,
  marketAdjustment,
  setMarketAdjustment,
  portfolioAverageRates,
}: ProjectionChartCardProps) => {
  const { currencyCode } = useCurrentUser();
  const formatCurrency = (value: number) => formatCurrencyWithCode(value, currencyCode);

  // Sort accounts by their final balance value (highest first) and remap data keys
  const { sortedAccounts, remappedRows } = (() => {
    if (projectionRows.length === 0 || accounts.length === 0) {
      return { sortedAccounts: accounts, remappedRows: projectionRows };
    }
    const lastRow = projectionRows[projectionRows.length - 1];
    const sorted = [...accounts].sort((a, b) => {
      const aIdx = accounts.indexOf(a);
      const bIdx = accounts.indexOf(b);
      const aVal = (lastRow[`account-${aIdx}`] as number) ?? 0;
      const bVal = (lastRow[`account-${bIdx}`] as number) ?? 0;
      return bVal - aVal;
    });
    // Remap projection rows so account-0, account-1, etc. match sorted order,
    // and split the total into investable vs property assets — home/vehicle
    // equity keeps growing after retirement and hides portfolio drawdown.
    const remapped = projectionRows.map((row) => {
      const newRow: ProjectionRow = {
        age: row.age,
        totalBalance: row.totalBalance,
        totalContributions: row.totalContributions,
      };
      let investable = 0;
      let property = 0;
      sorted.forEach((account, newIdx) => {
        const origIdx = accounts.indexOf(account);
        const value = row[`account-${origIdx}` as keyof ProjectionRow] as number;
        newRow[`account-${newIdx}` as keyof ProjectionRow] = value;
        if (isCombinedAssetType(account.accountType as AccountType)) property += value;
        else if (!isLiabilityAccountType(account.accountType as AccountType)) investable += value;
      });
      newRow.investable = investable;
      newRow.property = property;
      return newRow;
    });
    return { sortedAccounts: sorted, remappedRows: remapped };
  })();

  // Series visibility: the three aggregates default on, individual account
  // lines default off (toggle with the chips under the sliders).
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});
  const isVisible = (key: string) => visibility[key] ?? AGGREGATE_SERIES.has(key);
  const toggleSeries = (key: string) =>
    setVisibility((prev) => ({ ...prev, [key]: !(prev[key] ?? AGGREGATE_SERIES.has(key)) }));

  const seriesColorFor = (key: string): string => {
    if (key.startsWith('account-')) {
      const index = Number(key.slice('account-'.length));
      return accountLineColorAt(Number.isFinite(index) ? index : 0);
    }
    if (key === 'totalBalance') return plannerSeriesColors.totalBalance;
    if (key === 'investable') return plannerSeriesColors.investable;
    if (key === 'property') return plannerSeriesColors.property;
    return plannerSeriesColors.totalBalance;
  };

  const seriesChips = [
    { key: 'totalBalance', label: 'Total Portfolio' },
    { key: 'investable', label: 'Investable' },
    { key: 'property', label: 'Property' },
    ...sortedAccounts.map((account, index) => ({
      key: `account-${index}`,
      label: account.name || 'Unnamed',
    })),
  ];

  // Map account dataKey to account name
  const accountNameMap: Record<string, string> = {
    totalBalance: 'Total Portfolio',
    investable: 'Investable',
    property: 'Property',
    ...Object.fromEntries(sortedAccounts.map((a, i) => [`account-${i}`, a.name])),
  };

  // Custom tooltip formatter: show account name next to number, colored
  const tooltipFormatter = (value: number, name: string) => {
    const accountName = accountNameMap[name];
    if (accountName) {
      return (
        <span>
          <span style={{ color: seriesColorFor(name), fontWeight: 500 }}>{accountName}</span>:{' '}
          {formatCurrency(Number(value))}
        </span>
      );
    }
    return formatCurrency(Number(value));
  };

  // Custom label formatter to show total contributions
  const tooltipLabelFormatter = (
    label: string | number,
    payload: ReadonlyArray<{ payload?: Record<string, unknown> }>,
  ) => {
    const data = payload[0]?.payload as ProjectionRow | undefined;
    return (
      <div>
        <div className="font-medium">Age {label}</div>
        {data && (
          <div className="text-muted-foreground text-xs">
            Total contributions: {formatCurrency(data.totalContributions)}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Projection Chart</CardTitle>
          <CardDescription>
            Portfolio balance by age, {currentAge}–{projectionEndAge}.
          </CardDescription>
          <HelpDisclosure label="How to read this chart" className="mt-1">
            <p>
              Lines track the total portfolio plus each account. Investable excludes home and
              vehicle equity; property shows that equity separately.
            </p>
            <p>
              Market adjustment shifts every account&apos;s annual return by the same amount.
              Portfolio growth rates are balance-weighted averages of the visible series.
            </p>
            {projectionEndAge > targetAge ? (
              <p>Years past retirement include drawdown from the portfolio.</p>
            ) : null}
          </HelpDisclosure>
        </div>
        {toggleControl}
      </CardHeader>
      {!collapsed ? (
        <CardContent>
          <RangeSlider
            label="Retirement age"
            min={currentAge + 1}
            max={95}
            value={retirementAge}
            onChange={(age) => {
              setRetirementAge(age);
              if (age > projectionEndAge) setProjectionEndAge(age);
            }}
            valueLabel={`Age ${retirementAge}`}
            className="mb-4"
          />
          <RangeSlider
            label="Market adjustment"
            min={-5}
            max={0}
            step={0.25}
            value={marketAdjustment}
            onChange={setMarketAdjustment}
            tone={marketAdjustment < 0 ? 'destructive' : 'primary'}
            valueLabel={marketAdjustment === 0 ? 'Base' : `${marketAdjustment}%/yr`}
            className="mb-4"
          />
          {(() => {
            const segments = [
              { label: 'All', rate: portfolioAverageRates.all, visible: isVisible('totalBalance') },
              {
                label: 'Investable',
                rate: portfolioAverageRates.investable,
                visible: isVisible('investable'),
              },
              {
                label: 'Property',
                rate: portfolioAverageRates.property,
                visible: isVisible('property'),
              },
            ].filter((seg) => seg.visible && seg.rate !== null);
            if (segments.length === 0) return null;
            return (
              <p className="-mt-2 mb-4 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                <span className="text-muted-foreground">Portfolio growth (balance-weighted):</span>
                {segments.map((seg) => (
                  <span key={seg.label} className="font-medium">
                    {seg.label} {(seg.rate as number).toFixed(2)}%/yr
                  </span>
                ))}
              </p>
            );
          })()}
          <RangeSlider
            label="Projection range"
            min={targetAge}
            max={95}
            value={projectionEndAge}
            onChange={setProjectionEndAge}
            valueLabel={`Age ${projectionEndAge}`}
            className="mb-4"
          />
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground mr-1 text-xs">Show:</span>
            {seriesChips.map((chip) => (
              <Button
                key={chip.key}
                type="button"
                size="xs"
                variant={isVisible(chip.key) ? 'default' : 'outline'}
                aria-pressed={isVisible(chip.key)}
                onClick={() => toggleSeries(chip.key)}
              >
                <span
                  aria-hidden
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: seriesColorFor(chip.key) }}
                />
                {chip.label}
              </Button>
            ))}
          </div>
          <BreezeLineChart
            config={chartConfig}
            className="h-[320px] w-full"
            data={remappedRows}
            xAxisDataKey="age"
            margin={{ top: 8, right: 16, bottom: 8, left: 0 }}
            leftAxis={{
              dataKey: 'totalBalance',
              yAxisId: 'left',
              tickFormatter: (value: number) => {
                if (value >= 1000000) {
                  return `${(value / 1000000).toFixed(1)}M`;
                }
                if (value >= 1000) {
                  return `${(value / 1000).toFixed(0)}k`;
                }
                return `${value}`;
              },
            }}
            tooltipFormatter={tooltipFormatter}
            tooltipLabelFormatter={tooltipLabelFormatter}
          >
            <ReferenceLine
              x={retirementAge}
              yAxisId="left"
              stroke="var(--chart-header)"
              strokeDasharray="4 4"
              label={{
                value: 'Retirement',
                position: 'insideTopRight',
                fill: 'var(--muted-foreground)',
                fontSize: 10,
              }}
            />
            {isVisible('totalBalance') && (
              <Line
                type="monotone"
                dataKey="totalBalance"
                stroke={plannerSeriesColors.totalBalance}
                strokeWidth={3}
                dot={false}
                strokeDasharray="6 4"
                yAxisId="left"
              />
            )}
            {isVisible('investable') && (
              <Line
                type="monotone"
                dataKey="investable"
                stroke={plannerSeriesColors.investable}
                strokeWidth={2}
                dot={false}
                yAxisId="left"
              />
            )}
            {isVisible('property') && (
              <Line
                type="monotone"
                dataKey="property"
                stroke={plannerSeriesColors.property}
                strokeWidth={2}
                dot={false}
                strokeDasharray="2 2"
                yAxisId="left"
              />
            )}
            {sortedAccounts.map(
              (account, index) =>
                isVisible(`account-${index}`) && (
                  <Line
                    key={account.id}
                    type="monotone"
                    dataKey={`account-${index}`}
                    stroke={accountLineColorAt(index)}
                    strokeWidth={2}
                    dot={false}
                    yAxisId="left"
                  />
                ),
            )}
          </BreezeLineChart>
          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            {[
              { key: 'totalBalance', label: 'Total Portfolio' },
              { key: 'investable', label: 'Investable' },
              { key: 'property', label: 'Property' },
              ...sortedAccounts.map((account, index) => ({
                key: `account-${index}`,
                label: account.name || 'Unnamed',
              })),
            ]
              .filter((series) => isVisible(series.key))
              .map((series) => (
                <div key={series.key} className="inline-flex items-center gap-2">
                  <span
                    className="inline-block h-2 w-6 rounded-sm"
                    style={{ backgroundColor: seriesColorFor(series.key) }}
                  />
                  <span style={{ color: seriesColorFor(series.key) }}>{series.label}</span>
                </div>
              ))}
          </div>
        </CardContent>
      ) : null}
    </Card>
  );
};

export default ProjectionChartCard;
