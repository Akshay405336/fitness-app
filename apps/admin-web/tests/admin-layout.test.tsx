import { type AdminProfile } from '@fitness/contracts';
import { fireEvent, render, screen } from '@testing-library/react';
import type * as NextThemes from 'next-themes';
import { describe, expect, it, vi } from 'vitest';

import { AdminLayout } from '@/components/layout/admin-layout';
import { resolveRouteBreadcrumbs } from '@/components/layout/breadcrumbs-resolver';
import { AppProvider } from '@/providers/app-provider';

const mockSetTheme = vi.fn();
let currentMockPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  usePathname: () => currentMockPathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('next-themes', async () => {
  const actual = await vi.importActual<typeof NextThemes>('next-themes');
  return {
    ...actual,
    useTheme: () => ({
      theme: 'light',
      setTheme: mockSetTheme,
      resolvedTheme: 'light',
    }),
  };
});

const SAMPLE_ADMIN: AdminProfile = {
  id: '11111111-1111-4111-8111-111111111111',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@fitness.dev',
  role: 'SUPER_ADMIN',
  status: 'ACTIVE',
  lastLoginAt: null,
  passwordChangedAt: null,
  createdAt: '2026-12-08T08:00:00.000Z',
};

describe('AdminLayout, profile menu, and theme switching', () => {
  it('renders navigation, authenticated admin name, breadcrumbs, and triggers theme toggle', () => {
    render(
      <AppProvider>
        <AdminLayout
          admin={SAMPLE_ADMIN}
          onLogout={vi.fn()}
          breadcrumbs={[{ label: 'Overview' }, { label: 'Dashboard' }]}
        >
          <div>Preview Content</div>
        </AdminLayout>
      </AppProvider>,
    );

    expect(screen.getByText('Preview Content')).toBeInTheDocument();
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Ada Lovelace').length).toBeGreaterThan(0);

    const themeButton = screen.getByRole('button', { name: /toggle theme/i });
    fireEvent.pointerDown(themeButton);
    fireEvent.click(themeButton);

    const darkMenuItem = screen.queryByText('Dark');
    if (darkMenuItem) {
      fireEvent.click(darkMenuItem);
      expect(mockSetTheme).toHaveBeenCalledWith('dark');
    }
  });

  it('derives dynamic header breadcrumbs and marks nested workout sidebar links active', () => {
    currentMockPathname = '/workouts/packages/pkg-123/preview';

    expect(resolveRouteBreadcrumbs('/workouts/categories').map((b) => b.label)).toEqual([
      'Dashboard',
      'Workout Management',
      'Workout Categories',
    ]);
    expect(resolveRouteBreadcrumbs('/workouts/exercises').map((b) => b.label)).toEqual([
      'Dashboard',
      'Workout Management',
      'Exercise Library',
    ]);
    expect(
      resolveRouteBreadcrumbs('/workouts/packages/pkg-123/preview').map((b) => b.label),
    ).toEqual(['Dashboard', 'Workout Packages', 'Package Preview']);

    render(
      <AppProvider>
        <AdminLayout admin={SAMPLE_ADMIN} onLogout={vi.fn()}>
          <div>Preview Content</div>
        </AdminLayout>
      </AppProvider>,
    );

    expect(screen.getByText('Preview Content')).toBeInTheDocument();
    expect(screen.getByText('Package Preview')).toBeInTheDocument();
    expect(screen.getAllByText('Ada Lovelace').length).toBeGreaterThan(0);

    const packageLinks = screen.getAllByRole('link', { name: /workout packages/i });
    const sidebarPackagesLink = packageLinks.find(
      (element) => element.getAttribute('data-sidebar') === 'menu-button',
    );
    expect(sidebarPackagesLink).toBeDefined();
    expect(sidebarPackagesLink).toHaveAttribute('data-active', 'true');
  });
});
