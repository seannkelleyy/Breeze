'use client';
import ProjectionChartCard from './ProjectionChartCard';
import ProjectionTables from './ProjectionTables';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ChartConfig } from '@/components/ui/chart';
import type { ProjectionRow } from '../types/projection';

type SectionCollapse = {
  accountBreakdown: boolean;
  onToggle: (section: string) => void;
};

type AccountBreakdownRow = {
  id: string;
  name: string;
  ownerLabel: string;
  accountTypeLabel: string;
  employeeMonthly: number;
  matchMonthly: number;
  totalMonthly: number;
  annualEmployee: number;
  suggestedLimit: number;
  exceedsLimit: boolean;
  projectedValue: number;
};

interface ProjectionsSectionProps {
  currentAge: number;
  targetAge: number;
  chartConfig: ChartConfig;
  projectionRows: ProjectionRow[];
  accounts: Array<{ id: string; name: string; accountType: string }>;
  accountBreakdownRows: AccountBreakdownRow[];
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
  collapses: SectionCollapse;
}

const ToggleBtn = ({
  collapsed,
  label,
  onClick,
}: {
  collapsed: boolean;
  label: string;
  onClick: () => void;
}) => {
  const action = collapsed ? `Show ${label}` : `Hide ${label}`;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-expanded={!collapsed}
      aria-label={action}
      title={action}
    >
      {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
    </Button>
  );
};

export function ProjectionsSection({
  currentAge,
  targetAge,
  chartConfig,
  projectionRows,
  accounts,
  accountBreakdownRows,
  projectionEndAge,
  setProjectionEndAge,
  retirementAge,
  setRetirementAge,
  marketAdjustment,
  setMarketAdjustment,
  portfolioAverageRates,
  collapses,
}: ProjectionsSectionProps) {
  const { accountBreakdown, onToggle } = collapses;

  return (
    <div className="space-y-6">
      <ProjectionChartCard
        collapsed={false}
        toggleControl={null}
        currentAge={currentAge}
        targetAge={targetAge}
        chartConfig={chartConfig}
        projectionRows={projectionRows}
        accounts={accounts}
        projectionEndAge={projectionEndAge}
        setProjectionEndAge={setProjectionEndAge}
        retirementAge={retirementAge}
        setRetirementAge={setRetirementAge}
        marketAdjustment={marketAdjustment}
        setMarketAdjustment={setMarketAdjustment}
        portfolioAverageRates={portfolioAverageRates}
      />
      <ProjectionTables
        sections={{
          accountBreakdownCollapsed: accountBreakdown,
          accountBreakdownToggleControl: (
            <ToggleBtn
              collapsed={accountBreakdown}
              label="account breakdown"
              onClick={() => onToggle('accountBreakdown')}
            />
          ),
        }}
        data={{ accountBreakdownRows }}
      />
    </div>
  );
}
