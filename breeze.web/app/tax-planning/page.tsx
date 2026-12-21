'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageShell } from '@/components/common/PageShell';
import {
  useTaxEstimate,
  type CalculateTaxEstimateInput,
} from '@/features/taxes/hooks/useTaxEstimate';
import { TaxForm, TaxFormInputs } from '@/features/taxes/components/TaxForm';
import { TaxResults } from '@/features/taxes/components/TaxResults';

const TaxPlanning = () => {
  const [formInputs, setFormInputs] = useState<CalculateTaxEstimateInput | null>(null);
  const { data: estimate, isPending, error } = useTaxEstimate(formInputs, !!formInputs);

  const handleCalculate = (inputs: TaxFormInputs) => {
    // Convert form inputs to API format (numbers to strings)
    setFormInputs({
      year: inputs.year,
      filingStatus: inputs.filingStatus as CalculateTaxEstimateInput['filingStatus'],
      income: inputs.income.toString(),
      deduction: inputs.deductionAmount == null ? null : inputs.deductionAmount.toString(),
    });
  };

  return (
    <PageShell>
      <PageHeader
        icon={Calculator}
        title="Tax Estimator"
        subtitle="Estimate your federal tax liability based on your income, filing status, and deductions."
      />

      <TaxForm onCalculate={handleCalculate} isLoading={isPending} />

      {error && (
        <ErrorState
          title="Error calculating tax estimate"
          description={error.message || 'Please check your inputs and try again.'}
        />
      )}

      <TaxResults estimate={estimate} isLoading={isPending} />
    </PageShell>
  );
};

export default TaxPlanning;
