import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { replaceMock, userState } = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  userState: {
    isLoaded: true,
    isSignedIn: true,
    userId: 'user-1',
    accountError: null as string | null,
    retryAccountLoad: vi.fn(),
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

vi.mock('@/lib/providers/CurrentUserProvider', () => ({
  useCurrentUser: () => userState,
}));

import { RequireAuth } from '../RequireAuth';

const renderGate = () =>
  render(
    <RequireAuth>
      <p>Protected content</p>
    </RequireAuth>,
  );

describe('RequireAuth', () => {
  beforeEach(() => {
    replaceMock.mockReset();
    userState.retryAccountLoad.mockReset();
    userState.isLoaded = true;
    userState.isSignedIn = true;
    userState.userId = 'user-1';
    userState.accountError = null;
  });

  it('renders children once the signed-in user is resolved', () => {
    renderGate();

    expect(screen.getByText('Protected content')).toBeInTheDocument();
  });

  it('renders a spinner instead of children while the user is unresolved', () => {
    userState.userId = '';
    const { container } = renderGate();

    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('redirects signed-out visitors to the homepage', () => {
    userState.isSignedIn = false;
    userState.userId = '';
    renderGate();

    expect(replaceMock).toHaveBeenCalledWith('/');
  });

  it('shows the account error with a retry action instead of spinning forever', () => {
    userState.userId = '';
    userState.accountError = 'internal server error';
    renderGate();

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/couldn't load your account/i)).toBeInTheDocument();
    expect(screen.getByText('internal server error')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(userState.retryAccountLoad).toHaveBeenCalledTimes(1);
  });
});
