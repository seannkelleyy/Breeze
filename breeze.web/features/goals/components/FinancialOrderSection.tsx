'use client';
import { CheckCircle2, Circle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Goal } from '../types';

export function FinancialOrderSection({ steps }: { steps: Goal[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Financial Order of Operations</CardTitle>
        <CardDescription>Follow these steps in order to build your wealth.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {steps.map((step) => (
          <div key={step.id} className="flex items-center gap-3">
            {step.isCompleted ? (
              <CheckCircle2 className="text-success h-5 w-5 shrink-0" />
            ) : (
              <Circle className="text-muted-foreground h-5 w-5 shrink-0" />
            )}
            <span
              className={
                step.isCompleted ? 'text-muted-foreground text-sm line-through' : 'text-sm'
              }
            >
              {step.description}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
