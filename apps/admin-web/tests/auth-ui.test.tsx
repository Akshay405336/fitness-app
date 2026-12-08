import { type AdminProfile, AUTH_ERROR_CODES } from '@fitness/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginForm } from '@/features/auth/components/login-form';
import { AccountSecurityPage } from '@/features/auth/pages/account-security-page';
import { ApiClientError } from '@/lib/api/api-error';

const mockReplace = vi.fn();
const mockRefresh = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => '/account/security',
  useRouter: () => ({ replace: mockReplace, refresh: mockRefresh, push: mockPush }),
}));

const mockLoginAdmin = vi.fn();
const mockFetchAdminSessions = vi.fn();
const mockRevokeAdminSession = vi.fn();
const mockLogoutAllAdmin = vi.fn();
const mockLogoutAdmin = vi.fn();

vi.mock('@/features/auth/api/auth.api', () => ({
  loginAdmin: (...args: unknown[]) => mockLoginAdmin(...args),
  fetchAdminSessions: (...args: unknown[]) => mockFetchAdminSessions(...args),
  revokeAdminSession: (...args: unknown[]) => mockRevokeAdminSession(...args),
  logoutAllAdmin: (...args: unknown[]) => mockLogoutAllAdmin(...args),
  logoutAdmin: (...args: unknown[]) => mockLogoutAdmin(...args),
  fetchCurrentAdmin: vi.fn(),
}));

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const SAMPLE_ADMIN: AdminProfile = {
  id: '11111111-1111-4111-8111-111111111111',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@fitness.dev',
  role: 'SUPER_ADMIN',
  status: 'ACTIVE',
  lastLoginAt: '2026-12-08T09:00:00.000Z',
  passwordChangedAt: '2026-12-08T08:00:00.000Z',
  createdAt: '2026-12-08T08:00:00.000Z',
};

describe('Auth UI: LoginForm & AccountSecurityPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('validates login inputs inline, handles invalid credentials & 429, toggles password visibility, and redirects without storing JWTs in browser storage', async () => {
    renderWithQuery(<LoginForm />);

    // Submit empty form -> inline validation
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    });

    // Toggle password visibility
    const pwInput = screen.getByLabelText(/^password/i) as HTMLInputElement;
    expect(pwInput.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(pwInput.type).toBe('text');

    // Invalid credentials feedback
    mockLoginAdmin.mockRejectedValueOnce(
      new ApiClientError({
        statusCode: 401,
        code: AUTH_ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Invalid email or password.',
      }),
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'ada@fitness.dev' },
    });
    fireEvent.change(pwInput, { target: { value: 'WrongPass!123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid email address or password/i)).toBeInTheDocument();
    });

    // Rate limit 429 feedback
    mockLoginAdmin.mockRejectedValueOnce(
      new ApiClientError({
        statusCode: 429,
        code: AUTH_ERROR_CODES.TOO_MANY_LOGIN_ATTEMPTS,
        message: 'Locked',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText(/too many failed sign-in attempts/i)).toBeInTheDocument();
    });

    // Successful login redirects cleanly with zero browser storage tokens
    mockLoginAdmin.mockResolvedValueOnce({
      admin: SAMPLE_ADMIN,
      sessionId: '22222222-2222-4222-8222-222222222222',
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
    });
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('renders AccountSecurityPage, revokes individual session, and confirms logout-all', async () => {
    mockFetchAdminSessions.mockResolvedValue({
      sessions: [
        {
          id: '22222222-2222-4222-8222-222222222222',
          deviceName: 'Google Chrome on Windows',
          browser: 'Google Chrome',
          os: 'Windows',
          createdAt: '2026-12-08T09:00:00.000Z',
          lastUsedAt: '2026-12-08T09:30:00.000Z',
          expiresAt: '2026-12-15T09:00:00.000Z',
          isCurrent: true,
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          deviceName: 'Mozilla Firefox on Linux',
          browser: 'Mozilla Firefox',
          os: 'Linux',
          createdAt: '2026-12-08T08:00:00.000Z',
          lastUsedAt: '2026-12-08T08:30:00.000Z',
          expiresAt: '2026-12-15T08:00:00.000Z',
          isCurrent: false,
        },
      ],
    });
    mockRevokeAdminSession.mockResolvedValue({
      revokedSessionId: '33333333-3333-4333-8333-333333333333',
    });
    mockLogoutAllAdmin.mockResolvedValue({ revokedSessions: 2 });

    renderWithQuery(<AccountSecurityPage initialAdmin={SAMPLE_ADMIN} />);

    expect(screen.getByText('ada@fitness.dev')).toBeInTheDocument();
    expect(await screen.findByText('Mozilla Firefox on Linux')).toBeInTheDocument();

    // Revoke second session
    const revokeButtons = screen.getAllByRole('button', { name: /revoke/i });
    const targetRevokeButton = revokeButtons[1];
    expect(targetRevokeButton).toBeDefined();
    if (targetRevokeButton) {
      fireEvent.click(targetRevokeButton);
    }
    fireEvent.click(await screen.findByRole('button', { name: /revoke session/i }));

    await waitFor(() => {
      expect(mockRevokeAdminSession).toHaveBeenCalledWith('33333333-3333-4333-8333-333333333333');
    });

    // Logout all devices
    fireEvent.click(screen.getByRole('button', { name: /log out of all devices/i }));
    fireEvent.click(await screen.findByRole('button', { name: /log out all devices/i }));

    await waitFor(() => {
      expect(mockLogoutAllAdmin).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith('/login');
    });
  });
});
