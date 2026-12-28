import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HelpDisclosure } from '../HelpDisclosure';

describe('HelpDisclosure', () => {
  it('starts closed and reveals explanation content on demand', () => {
    render(
      <HelpDisclosure>
        <p>Market adjustment shifts every annual return by the same percentage.</p>
      </HelpDisclosure>,
    );

    const summary = screen.getByText('How this works');
    const details = summary.closest('details');
    expect(details).not.toBeNull();
    expect(details?.open).toBe(false);

    fireEvent.click(summary);
    expect(details?.open).toBe(true);
    expect(
      screen.getByText('Market adjustment shifts every annual return by the same percentage.'),
    ).toBeInTheDocument();
  });

  it('supports a custom summary label', () => {
    render(
      <HelpDisclosure label="How withdrawals are ordered">
        <p>HSA receipts first.</p>
      </HelpDisclosure>,
    );

    expect(screen.getByText('How withdrawals are ordered')).toBeInTheDocument();
  });
});
