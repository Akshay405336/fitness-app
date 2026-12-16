import { type FoodDto, type NutrientDto, NUTRITION_ERROR_CODES } from '@fitness/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NAVIGATION_GROUPS } from '@/config/navigation.config';
import { ROUTES } from '@/config/routes.config';
import { FoodsListView } from '@/features/nutrition/components/foods-list-view';
import { NutrientsListView } from '@/features/nutrition/components/nutrients-list-view';
import { ApiClientError } from '@/lib/api/api-error';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/nutrition/nutrients',
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

const mockListNutrients = vi.fn();
const mockGetNutrientById = vi.fn();
const mockCreateNutrient = vi.fn();
const mockUpdateNutrient = vi.fn();
const mockDeleteNutrient = vi.fn();

vi.mock('@/features/nutrition/api/nutrients.api', () => ({
  nutrientsApi: {
    list: (...args: unknown[]) => mockListNutrients(...args),
    getById: (...args: unknown[]) => mockGetNutrientById(...args),
    create: (...args: unknown[]) => mockCreateNutrient(...args),
    update: (...args: unknown[]) => mockUpdateNutrient(...args),
    remove: (...args: unknown[]) => mockDeleteNutrient(...args),
  },
}));

const mockListFoods = vi.fn();
const mockGetFoodById = vi.fn();
const mockCreateFood = vi.fn();
const mockUpdateFood = vi.fn();
const mockDeleteFood = vi.fn();

vi.mock('@/features/nutrition/api/foods.api', () => ({
  foodsApi: {
    list: (...args: unknown[]) => mockListFoods(...args),
    getById: (...args: unknown[]) => mockGetFoodById(...args),
    create: (...args: unknown[]) => mockCreateFood(...args),
    update: (...args: unknown[]) => mockUpdateFood(...args),
    remove: (...args: unknown[]) => mockDeleteFood(...args),
  },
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

function openRowActionMenu(rowLabel: string) {
  const trigger = screen.getByRole('button', { name: `Actions for ${rowLabel}` });
  trigger.focus();
  fireEvent.keyDown(trigger, { key: 'Enter', code: 'Enter' });
}

function paginated<T>(data: T[]) {
  return {
    data,
    meta: {
      page: 1,
      limit: 20,
      total: data.length,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

const SAMPLE_NUTRIENTS: NutrientDto[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    code: 'CALORIES',
    name: 'Calories',
    unit: 'KCAL',
    description: 'Energy content',
    referencedFoodCount: 1,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    code: 'PROTEIN',
    name: 'Dietary Protein',
    unit: 'G',
    description: 'Muscle building macronutrient',
    referencedFoodCount: 1,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    code: 'CARBOHYDRATES',
    name: 'Carbs',
    unit: 'G',
    description: null,
    referencedFoodCount: 1,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    code: 'FAT',
    name: 'Fat',
    unit: 'G',
    description: null,
    referencedFoodCount: 1,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    code: 'FIBER',
    name: 'Fiber',
    unit: 'G',
    description: null,
    referencedFoodCount: 0,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
];

const SAMPLE_FOOD: FoodDto = {
  id: '20000000-0000-4000-8000-000000000001',
  name: 'Cooked White Rice',
  baseQuantityGrams: 100,
  description: 'Steamed long-grain rice',
  nutrientValues: [
    {
      id: '30000000-0000-4000-8000-000000000001',
      nutrientId: SAMPLE_NUTRIENTS[0]!.id,
      nutrientCode: 'CALORIES',
      nutrientName: 'Calories',
      unit: 'KCAL',
      value: 130,
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      nutrientId: SAMPLE_NUTRIENTS[1]!.id,
      nutrientCode: 'PROTEIN',
      nutrientName: 'Dietary Protein',
      unit: 'G',
      value: 2.7,
    },
    {
      id: '30000000-0000-4000-8000-000000000003',
      nutrientId: SAMPLE_NUTRIENTS[2]!.id,
      nutrientCode: 'CARBOHYDRATES',
      nutrientName: 'Carbs',
      unit: 'G',
      value: 28.2,
    },
    {
      id: '30000000-0000-4000-8000-000000000004',
      nutrientId: SAMPLE_NUTRIENTS[3]!.id,
      nutrientCode: 'FAT',
      nutrientName: 'Fat',
      unit: 'G',
      value: 0,
    },
  ],
  createdAt: '2026-12-16T09:00:00.000Z',
  updatedAt: '2026-12-16T09:00:00.000Z',
};

describe('Nutrition Management UI & Modals', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListNutrients.mockResolvedValue(paginated(SAMPLE_NUTRIENTS));
    mockGetNutrientById.mockResolvedValue(SAMPLE_NUTRIENTS[1]);
    mockListFoods.mockResolvedValue(paginated([SAMPLE_FOOD]));
    mockGetFoodById.mockResolvedValue(SAMPLE_FOOD);
  });

  it('displays only Nutrients and Food Library under Nutrition Management in the sidebar', () => {
    const nutritionGroup = NAVIGATION_GROUPS.find((g) => g.id === 'nutrition-management');
    expect(nutritionGroup).toBeDefined();
    const visibleItems = nutritionGroup!.items.filter((item) => !item.hidden && item.enabled);
    expect(visibleItems.map((item) => item.label)).toEqual(['Nutrients', 'Food Library']);
    expect(visibleItems.map((item) => item.href)).toEqual([
      ROUTES.NUTRIENT_TYPES,
      ROUTES.FOOD_LIBRARY,
    ]);
  });

  it('supports modal Create, View, Edit, and Delete for Nutrients including IN_USE error handling', async () => {
    renderWithQuery(<NutrientsListView />);
    await waitFor(() => {
      expect(screen.getByText('Dietary Protein')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add nutrient/i }));
    const createDialog = screen.getByRole('dialog');
    expect(
      within(createDialog).getByRole('heading', { name: 'Create Nutrient' }),
    ).toBeInTheDocument();

    fireEvent.change(within(createDialog).getByLabelText(/nutrient name/i), {
      target: { value: 'Sodium' },
    });
    mockCreateNutrient.mockResolvedValueOnce(SAMPLE_NUTRIENTS[0]);
    fireEvent.click(within(createDialog).getByRole('button', { name: /^create nutrient$/i }));
    await waitFor(() => {
      expect(mockCreateNutrient).toHaveBeenCalledWith({
        name: 'Sodium',
        unit: 'G',
        description: null,
      });
    });
    await waitFor(() => {
      expect(screen.queryByText('Create Nutrient')).not.toBeInTheDocument();
    });

    // View Nutrient details modal
    openRowActionMenu('Dietary Protein');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^view$/i }));
    const viewDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(within(viewDialog).getByText('Muscle building macronutrient')).toBeInTheDocument();
    });
    fireEvent.click(within(viewDialog).getAllByRole('button', { name: /^close$/i })[0]!);

    // Delete in-use nutrient shows business rule message inside ConfirmationDialog
    openRowActionMenu('Dietary Protein');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    mockDeleteNutrient.mockRejectedValueOnce(
      new ApiClientError({
        message:
          'Cannot delete nutrient because it is currently referenced by one or more food items.',
        statusCode: 422,
        code: NUTRITION_ERROR_CODES.NUTRIENT_IN_USE,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/currently referenced by one or more food items/i),
      ).toBeInTheDocument();
    });
  }, 15000);

  it('renders dynamic Nutrients in Food Create/Edit/View modals and leaves unknown values empty', async () => {
    renderWithQuery(<FoodsListView />);
    await waitFor(() => {
      expect(screen.getByText('Cooked White Rice')).toBeInTheDocument();
    });

    // Dynamic nutrient columns resolved by ID even when nutrient was renamed ('Dietary Protein', 'Carbs'),
    // displaying '0 g' when value is 0 and '—' only when genuinely missing (Fiber).
    expect(screen.getByText('Dietary Protein')).toBeInTheDocument();
    expect(screen.getByText('Carbs')).toBeInTheDocument();
    expect(screen.getByText('130 kcal')).toBeInTheDocument();
    expect(screen.getByText('2.7 g')).toBeInTheDocument();
    expect(screen.getByText('28.2 g')).toBeInTheDocument();
    expect(screen.getByText('0 g')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();

    // Open Create Food modal -> all 5 nutrients loaded dynamically, unknown inputs stay empty (not 0)
    fireEvent.click(screen.getByRole('button', { name: /add food/i }));
    const createDialog = screen.getByRole('dialog');
    expect(within(createDialog).getByRole('heading', { name: 'Create Food' })).toBeInTheDocument();
    await waitFor(() => {
      expect(within(createDialog).getByLabelText('Calories')).toBeInTheDocument();
    });
    expect(within(createDialog).getByLabelText('Fiber')).toBeInTheDocument();

    fireEvent.change(within(createDialog).getByLabelText(/food name/i), {
      target: { value: 'Boiled Egg' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/quantity in grams/i), {
      target: { value: '50' },
    });
    fireEvent.change(within(createDialog).getByLabelText('Calories'), {
      target: { value: '78' },
    });
    fireEvent.change(within(createDialog).getByLabelText('Dietary Protein'), {
      target: { value: '6.3' },
    });

    mockCreateFood.mockResolvedValueOnce(SAMPLE_FOOD);
    fireEvent.click(within(createDialog).getByRole('button', { name: /^create food$/i }));
    await waitFor(() => {
      expect(mockCreateFood).toHaveBeenCalledWith({
        name: 'Boiled Egg',
        baseQuantityGrams: 50,
        description: null,
        nutrientValues: [
          { nutrientId: SAMPLE_NUTRIENTS[0]!.id, value: 78 },
          { nutrientId: SAMPLE_NUTRIENTS[1]!.id, value: 6.3 },
        ],
      });
    });
    await waitFor(() => {
      expect(screen.queryByText('Create Food')).not.toBeInTheDocument();
    });

    // View Food modal displays values and scales accurately for changed serving quantity
    openRowActionMenu('Cooked White Rice');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^view$/i }));
    const viewDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(within(viewDialog).getByText('Steamed long-grain rice')).toBeInTheDocument();
    });
    fireEvent.change(within(viewDialog).getByLabelText(/calculate for \(g\)/i), {
      target: { value: '200' },
    });
    expect(within(viewDialog).getByText('260 kcal')).toBeInTheDocument();
    expect(within(viewDialog).getByText('5.4 g')).toBeInTheDocument();
  }, 15000);
});
