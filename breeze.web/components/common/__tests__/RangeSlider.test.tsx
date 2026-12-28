import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RangeSlider } from '../RangeSlider';

describe('RangeSlider', () => {
  it('associates the label with the input and reports numeric values', () => {
    const onChange = vi.fn();
    render(
      <RangeSlider
        label="Retirement age"
        min={40}
        max={95}
        value={60}
        onChange={onChange}
        valueLabel="Age 60"
      />,
    );

    const slider = screen.getByLabelText('Retirement age:');
    expect(slider).toHaveValue('60');
    expect(slider).toHaveAttribute('aria-valuetext', 'Age 60');

    fireEvent.change(slider, { target: { value: '65' } });
    expect(onChange).toHaveBeenCalledWith(65);
  });

  it('applies the destructive tone for negative adjustments', () => {
    render(
      <RangeSlider
        label="Market adjustment"
        min={-5}
        max={0}
        step={0.25}
        value={-2}
        onChange={() => {}}
        valueLabel="-2%/yr"
        tone="destructive"
      />,
    );

    expect(screen.getByLabelText('Market adjustment:')).toHaveClass('accent-destructive');
    expect(screen.getByText('-2%/yr')).toHaveClass('text-destructive');
  });
});
