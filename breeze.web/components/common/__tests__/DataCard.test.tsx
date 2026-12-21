import { fireEvent, render, screen } from '@testing-library/react';
import { Trash2 } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { DataCard } from '../DataCard';

describe('DataCard', () => {
  it('renders edit and delete actions as ghost buttons with accessible names', () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <DataCard icon={<Trash2 />} name="Checking" canDelete onEdit={onEdit} onDelete={onDelete} />,
    );

    const editButton = screen.getByRole('button', { name: 'Edit Checking' });
    const deleteButton = screen.getByRole('button', { name: 'Delete Checking' });

    expect(editButton).toHaveAttribute('title', 'Edit');
    expect(editButton.className).not.toContain('bg-destructive');
    expect(deleteButton).toHaveAttribute('title', 'Delete');
    expect(deleteButton.className).toContain('hover:text-destructive');
    expect(deleteButton.className).not.toContain('bg-destructive');

    fireEvent.click(editButton);
    fireEvent.click(deleteButton);
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it('hides the delete action when deletion is not allowed', () => {
    render(<DataCard icon={<Trash2 />} name="Checking" onDelete={() => {}} />);
    expect(screen.queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument();
  });
});
