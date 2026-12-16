import { WORKOUT_ERROR_CODES, type WorkoutCategoryDto } from '@fitness/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CategoriesView } from '@/features/workout/components/categories-view';
import { ApiClientError } from '@/lib/api/api-error';

const mockListCategories = vi.fn();
const mockCreateCategory = vi.fn();
const mockUpdateCategory = vi.fn();
const mockChangeCategoryStatus = vi.fn();
const mockArchiveCategory = vi.fn();
const mockRestoreCategory = vi.fn();
const mockDeleteCategory = vi.fn();

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}));

vi.mock('@/features/workout/api/workout-master.api', () => ({
  workoutMasterApi: {
    listCategories: (...args: unknown[]) => mockListCategories(...args),
    createCategory: (...args: unknown[]) => mockCreateCategory(...args),
    updateCategory: (...args: unknown[]) => mockUpdateCategory(...args),
    changeCategoryStatus: (...args: unknown[]) => mockChangeCategoryStatus(...args),
    archiveCategory: (...args: unknown[]) => mockArchiveCategory(...args),
    restoreCategory: (...args: unknown[]) => mockRestoreCategory(...args),
    deleteCategory: (...args: unknown[]) => mockDeleteCategory(...args),
  },
}));

const SAMPLE_CATEGORIES: WorkoutCategoryDto[] = [
  {
    id: 'cat-1',
    name: 'Strength Training',
    slug: 'strength-training',
    description: 'Build foundational force and load tolerance.',
    displayOrder: 1,
    status: 'ACTIVE',
    archivedAt: null,
    exerciseCount: 4,
    packageCount: 1,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-05T12:00:00.000Z',
  },
  {
    id: 'cat-2',
    name: 'Mobility Flow',
    slug: 'mobility-flow',
    description: null,
    displayOrder: 2,
    status: 'INACTIVE',
    archivedAt: null,
    exerciseCount: 0,
    packageCount: 0,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-06T12:00:00.000Z',
  },
];

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function openRowActionMenu(categoryName: string) {
  const trigger = screen.getByRole('button', { name: `Actions for ${categoryName}` });
  trigger.focus();
  fireEvent.keyDown(trigger, { key: 'Enter', code: 'Enter' });
}

describe('Workout Categories CRUD modals', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListCategories.mockResolvedValue({
      data: SAMPLE_CATEGORIES,
      meta: {
        page: 1,
        limit: 20,
        total: SAMPLE_CATEGORIES.length,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
  });

  it('opens Create Workout Category modal from Add Category, validates inputs, handles duplicate/server errors, prevents double submit, and refreshes list', async () => {
    renderWithQuery(<CategoriesView />);

    await waitFor(() => {
      expect(screen.getByText('Strength Training')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add category/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Create Workout Category')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^cancel$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^create category$/i })).toBeInTheDocument();

    // Validation below respective fields
    fireEvent.click(screen.getByRole('button', { name: /^create category$/i }));
    await waitFor(() => {
      expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'HIIT Conditioning' } });
    fireEvent.change(screen.getByLabelText(/^slug/i), { target: { value: 'Invalid Slug!' } });
    fireEvent.click(screen.getByRole('button', { name: /^create category$/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/slug must be at least 2 characters and contain lowercase letters/i),
      ).toBeInTheDocument();
    });

    // Server conflict mapped cleanly to Name field
    fireEvent.change(screen.getByLabelText(/^slug/i), { target: { value: 'hiit-conditioning' } });
    mockCreateCategory.mockRejectedValueOnce(
      new ApiClientError({
        statusCode: 409,
        code: WORKOUT_ERROR_CODES.CATEGORY_NAME_CONFLICT,
        message: 'Workout category with name "HIIT Conditioning" already exists.',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /^create category$/i }));
    await waitFor(() => {
      expect(
        screen.getByText('Workout category with name "HIIT Conditioning" already exists.'),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Deferred submit checks loading state + duplicate submit prevention + clean close
    mockCreateCategory.mockClear();
    let resolveCreate!: (val: WorkoutCategoryDto) => void;
    mockCreateCategory.mockImplementationOnce(
      () =>
        new Promise<WorkoutCategoryDto>((resolve) => {
          resolveCreate = resolve;
        }),
    );

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'Kettlebell Power' } });
    fireEvent.change(screen.getByLabelText(/^slug/i), { target: { value: 'kettlebell-power' } });
    const submitBtn = screen.getByRole('button', { name: /^create category$/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /creating\.\.\./i })).toBeDisabled();
    });
    // Clicking again while disabled does not trigger a duplicate submission
    fireEvent.click(screen.getByRole('button', { name: /creating\.\.\./i }));
    expect(mockCreateCategory).toHaveBeenCalledTimes(1);

    resolveCreate({
      id: 'cat-3',
      name: 'Kettlebell Power',
      slug: 'kettlebell-power',
      description: null,
      displayOrder: 0,
      status: 'ACTIVE',
      archivedAt: null,
      exerciseCount: 0,
      packageCount: 0,
      createdAt: '2026-12-08T10:00:00.000Z',
      updatedAt: '2026-12-08T10:00:00.000Z',
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Workout category created.');

    // Reopening Create resets previous state
    fireEvent.click(screen.getByRole('button', { name: /add category/i }));
    expect((screen.getByLabelText(/^name/i) as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText(/^slug/i) as HTMLInputElement).value).toBe('');
  });

  it('opens read-only View modal and Edit modal prefilled while preserving search filter', async () => {
    renderWithQuery(<CategoriesView />);

    await waitFor(() => {
      expect(screen.getByText('Strength Training')).toBeInTheDocument();
    });

    // Apply search filter and wait for filtered query result
    const searchInput = screen.getByPlaceholderText(/search categories/i);
    fireEvent.change(searchInput, { target: { value: 'Strength' } });

    // Open View modal by clicking category name
    fireEvent.click(await screen.findByRole('button', { name: 'Strength Training' }));
    const detailDialog = screen.getByRole('dialog');
    expect(within(detailDialog).getByText('Workout Category Details')).toBeInTheDocument();
    expect(
      within(detailDialog).getByText('Build foundational force and load tolerance.'),
    ).toBeInTheDocument();
    expect(within(detailDialog).getByText(/4 exercises · 1 package/i)).toBeInTheDocument();

    const [footerCloseButton] = within(detailDialog).getAllByRole('button', { name: /^close$/i });
    fireEvent.click(footerCloseButton!);
    await waitFor(() => {
      expect(screen.queryByText('Workout Category Details')).not.toBeInTheDocument();
    });

    // Open Edit modal via row action menu
    openRowActionMenu('Strength Training');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^edit$/i }));

    expect(screen.getByText('Edit Workout Category')).toBeInTheDocument();
    expect((screen.getByLabelText(/^name/i) as HTMLInputElement).value).toBe('Strength Training');
    expect((screen.getByLabelText(/^slug/i) as HTMLInputElement).value).toBe('strength-training');
    expect(screen.getByRole('button', { name: /^save changes$/i })).toBeInTheDocument();

    mockUpdateCategory.mockResolvedValueOnce({
      ...SAMPLE_CATEGORIES[0]!,
      name: 'Strength & Force',
    });

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'Strength & Force' } });
    fireEvent.click(screen.getByRole('button', { name: /^save changes$/i }));

    await waitFor(() => {
      expect(mockUpdateCategory).toHaveBeenCalledWith('cat-1', {
        name: 'Strength & Force',
        slug: 'strength-training',
        description: 'Build foundational force and load tolerance.',
        displayOrder: 1,
        status: 'ACTIVE',
      });
    });

    await waitFor(() => {
      expect(screen.queryByText('Edit Workout Category')).not.toBeInTheDocument();
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Workout category updated.');
    // Search input value preserved after mutation
    expect((screen.getByPlaceholderText(/search categories/i) as HTMLInputElement).value).toBe(
      'Strength',
    );
  });

  it('opens Delete confirmation dialog with category name, handles in-use business error clearly, and deletes unreferenced categories', async () => {
    renderWithQuery(<CategoriesView />);

    await waitFor(() => {
      expect(screen.getByText('Strength Training')).toBeInTheDocument();
    });

    // Trigger Delete on referenced category
    openRowActionMenu('Strength Training');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));

    expect(screen.getByText('Delete Workout Category')).toBeInTheDocument();
    expect(screen.getByText(/permanently delete "Strength Training"/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^cancel$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^delete$/i })).toBeInTheDocument();

    mockDeleteCategory.mockRejectedValueOnce(
      new ApiClientError({
        statusCode: 422,
        code: WORKOUT_ERROR_CODES.CATEGORY_IN_USE,
        message:
          'Cannot delete workout category because it is still referenced by exercises or workout packages. Archive it instead.',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(
        screen.getByText(
          /Cannot delete "Strength Training" because it is associated with 4 exercises and 1 package/i,
        ),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    // Delete unreferenced category succeeds
    mockDeleteCategory.mockResolvedValueOnce({ deleted: true, id: 'cat-2' });
    openRowActionMenu('Mobility Flow');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    expect(screen.getByText(/permanently delete "Mobility Flow"/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(mockDeleteCategory).toHaveBeenCalledWith('cat-2');
    });
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Category deleted.');
  });
});
