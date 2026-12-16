import {
  type EquipmentDto,
  type ExerciseDetailDto,
  type ExerciseSummaryDto,
  type MuscleGroupDto,
  WORKOUT_ERROR_CODES,
  type WorkoutCategoryDto,
  type WorkoutDayDetailDto,
  type WorkoutDaySummaryDto,
  type WorkoutPackageDetailDto,
  type WorkoutPackageSummaryDto,
  type WorkoutWeekDetailDto,
  type WorkoutWeekSummaryDto,
} from '@fitness/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EquipmentView } from '@/features/workout/components/equipment-view';
import { ExercisesListView } from '@/features/workout/components/exercises-list-view';
import { MuscleGroupsView } from '@/features/workout/components/muscle-groups-view';
import { PackagePreviewView } from '@/features/workout/components/package-preview-view';
import { PackagesListView } from '@/features/workout/components/packages-list-view';
import { WorkoutDaysListView } from '@/features/workout/components/workout-days-list-view';
import { WorkoutWeeksListView } from '@/features/workout/components/workout-weeks-list-view';
import { ApiClientError } from '@/lib/api/api-error';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/workouts/packages',
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockListCategories = vi.fn();
const mockListMuscleGroups = vi.fn();
const mockCreateMuscleGroup = vi.fn();
const mockUpdateMuscleGroup = vi.fn();
const mockDeleteMuscleGroup = vi.fn();
const mockListEquipment = vi.fn();
const mockCreateEquipment = vi.fn();
const mockUpdateEquipment = vi.fn();
const mockDeleteEquipment = vi.fn();

vi.mock('@/features/workout/api/workout-master.api', () => ({
  workoutMasterApi: {
    listCategories: (...args: unknown[]) => mockListCategories(...args),
    listMuscleGroups: (...args: unknown[]) => mockListMuscleGroups(...args),
    createMuscleGroup: (...args: unknown[]) => mockCreateMuscleGroup(...args),
    updateMuscleGroup: (...args: unknown[]) => mockUpdateMuscleGroup(...args),
    deleteMuscleGroup: (...args: unknown[]) => mockDeleteMuscleGroup(...args),
    changeMuscleGroupStatus: vi.fn(),
    archiveMuscleGroup: vi.fn(),
    restoreMuscleGroup: vi.fn(),
    listEquipment: (...args: unknown[]) => mockListEquipment(...args),
    createEquipment: (...args: unknown[]) => mockCreateEquipment(...args),
    updateEquipment: (...args: unknown[]) => mockUpdateEquipment(...args),
    deleteEquipment: (...args: unknown[]) => mockDeleteEquipment(...args),
    changeEquipmentStatus: vi.fn(),
    archiveEquipment: vi.fn(),
    restoreEquipment: vi.fn(),
  },
}));

const mockListExercises = vi.fn();
const mockGetExerciseById = vi.fn();
const mockGetExerciseUsage = vi.fn();
const mockCreateExercise = vi.fn();
const mockUpdateExercise = vi.fn();
const mockDeleteExercise = vi.fn();

vi.mock('@/features/workout/api/workout-exercises.api', () => ({
  workoutExercisesApi: {
    list: (...args: unknown[]) => mockListExercises(...args),
    getById: (...args: unknown[]) => mockGetExerciseById(...args),
    getUsage: (...args: unknown[]) => mockGetExerciseUsage(...args),
    create: (...args: unknown[]) => mockCreateExercise(...args),
    update: (...args: unknown[]) => mockUpdateExercise(...args),
    remove: (...args: unknown[]) => mockDeleteExercise(...args),
    publish: vi.fn(),
    unpublish: vi.fn(),
    archive: vi.fn(),
    restore: vi.fn(),
    duplicate: vi.fn(),
  },
  uploadWorkoutMedia: vi.fn(),
}));

const mockListPackages = vi.fn();
const mockGetPackageById = vi.fn();
const mockCreatePackage = vi.fn();
const mockUpdatePackage = vi.fn();
const mockDeletePackage = vi.fn();

const mockListWorkoutDays = vi.fn();
const mockGetWorkoutDayById = vi.fn();
const mockCreateWorkoutDay = vi.fn();
const mockUpdateWorkoutDay = vi.fn();
const mockDeleteWorkoutDay = vi.fn();

vi.mock('@/features/workout/api/workout-days.api', () => ({
  workoutDaysApi: {
    list: (...args: unknown[]) => mockListWorkoutDays(...args),
    getById: (...args: unknown[]) => mockGetWorkoutDayById(...args),
    create: (...args: unknown[]) => mockCreateWorkoutDay(...args),
    update: (...args: unknown[]) => mockUpdateWorkoutDay(...args),
    remove: (...args: unknown[]) => mockDeleteWorkoutDay(...args),
  },
}));

const mockListWorkoutWeeks = vi.fn();
const mockGetWorkoutWeekById = vi.fn();
const mockCreateWorkoutWeek = vi.fn();
const mockUpdateWorkoutWeek = vi.fn();
const mockDeleteWorkoutWeek = vi.fn();

vi.mock('@/features/workout/api/workout-weeks.api', () => ({
  workoutWeeksApi: {
    list: (...args: unknown[]) => mockListWorkoutWeeks(...args),
    getById: (...args: unknown[]) => mockGetWorkoutWeekById(...args),
    create: (...args: unknown[]) => mockCreateWorkoutWeek(...args),
    update: (...args: unknown[]) => mockUpdateWorkoutWeek(...args),
    remove: (...args: unknown[]) => mockDeleteWorkoutWeek(...args),
  },
}));

vi.mock('@/features/workout/api/workout-packages.api', () => ({
  workoutPackagesApi: {
    list: (...args: unknown[]) => mockListPackages(...args),
    getById: (...args: unknown[]) => mockGetPackageById(...args),
    create: (...args: unknown[]) => mockCreatePackage(...args),
    update: (...args: unknown[]) => mockUpdatePackage(...args),
    remove: (...args: unknown[]) => mockDeletePackage(...args),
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

const SAMPLE_CATEGORIES: WorkoutCategoryDto[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Strength Training',
    slug: 'strength-training',
    description: null,
    displayOrder: 1,
    status: 'ACTIVE',
    archivedAt: null,
    exerciseCount: 1,
    packageCount: 1,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
];

const SAMPLE_MUSCLE_GROUPS: MuscleGroupDto[] = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Quadriceps',
    slug: 'quadriceps',
    bodyRegion: 'LOWER_BODY',
    description: 'Front thigh extensor group.',
    displayOrder: 1,
    status: 'ACTIVE',
    archivedAt: null,
    exerciseCount: 3,
    packageCount: 1,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
];

const SAMPLE_EQUIPMENT: EquipmentDto[] = [
  {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Dumbbell',
    slug: 'dumbbell',
    description: 'Free weight pairs.',
    displayOrder: 1,
    status: 'ACTIVE',
    archivedAt: null,
    exerciseCount: 2,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
];

const SAMPLE_EXERCISE_SUMMARY: ExerciseSummaryDto = {
  id: '44444444-4444-4444-8444-444444444444',
  exerciseCode: 'EX-SQUAT-01',
  name: 'Goblet Squat',
  slug: 'goblet-squat',
  shortDescription: 'Front-loaded dumbbell squat.',
  categoryLabel: null,
  targetMusclesLabel: null,
  equipmentLabel: null,
  focusAreas: 'Quadriceps, Glutes',
  howToPerform: 'Hold dumbbell vertically at chest height and squat.',
  commonMistakes: 'Allowing knees to cave inward.',
  defaultDurationSeconds: 30,
  difficulty: 'BEGINNER',
  locations: ['GYM', 'HOME'],
  trackingMode: 'WEIGHT_AND_REPS',
  status: 'PUBLISHED',
  isBodyweight: false,
  thumbnailMedia: null,
  hasVideo: true,
  categories: [
    { id: SAMPLE_CATEGORIES[0]!.id, name: 'Strength Training', slug: 'strength-training' },
  ],
  muscleGroups: [
    {
      id: SAMPLE_MUSCLE_GROUPS[0]!.id,
      name: 'Quadriceps',
      slug: 'quadriceps',
      bodyRegion: 'LOWER_BODY',
      role: 'PRIMARY',
    },
  ],
  equipment: [{ id: SAMPLE_EQUIPMENT[0]!.id, name: 'Dumbbell', slug: 'dumbbell' }],
  packageUsageCount: 1,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
};

const SAMPLE_EXERCISE_DETAIL: ExerciseDetailDto = {
  ...SAMPLE_EXERCISE_SUMMARY,
  description: 'Hold dumbbell at chest height and squat to parallel.',
  safetyNotes: 'Keep spine neutral.',
  videoMedia: {
    id: '55555555-5555-4555-8555-555555555555',
    storageKey: 'videos/goblet-squat.mp4',
    provider: 'local',
    mediaKind: 'VIDEO',
    purpose: 'EXERCISE_VIDEO',
    originalFileName: 'goblet-squat.mp4',
    mimeType: 'video/mp4',
    fileSizeBytes: 1024000,
    width: null,
    height: null,
    durationSeconds: 20,
    accessUrl:
      'http://localhost:4000/api/v1/workouts/media/55555555-5555-4555-8555-555555555555/content',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  defaultSets: 3,
  defaultRepsMin: 10,
  defaultRepsMax: 12,
  defaultWeightKg: 12,
  defaultDistanceMeters: null,
  defaultRestSeconds: 60,
  defaultTempo: '3-1-1-0',
  instructions: [
    { stepNumber: 1, title: 'Setup', description: 'Hold dumbbell vertically.', tip: null },
  ],
  version: 1,
  publishedVersion: 1,
  alternatives: [],
  publishedAt: '2026-12-02T10:00:00.000Z',
  archivedAt: null,
};

const SECOND_EXERCISE_SUMMARY: ExerciseSummaryDto = {
  ...SAMPLE_EXERCISE_SUMMARY,
  id: '88888888-8888-4888-8888-888888888888',
  exerciseCode: 'EX-PLANK-01',
  name: 'Forearm Plank',
  slug: 'forearm-plank',
  focusAreas: 'Core',
  defaultDurationSeconds: 45,
};

const SAMPLE_WORKOUT_DAY_SUMMARY: WorkoutDaySummaryDto = {
  id: '99999999-9999-4999-8999-999999999999',
  name: 'Day 1',
  totalExercises: 2,
  totalDurationSeconds: 75,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
};

const SAMPLE_WORKOUT_DAY_DETAIL: WorkoutDayDetailDto = {
  ...SAMPLE_WORKOUT_DAY_SUMMARY,
  exercises: [
    {
      id: 'aaaa1111-1111-4111-8111-111111111111',
      exerciseId: SAMPLE_EXERCISE_SUMMARY.id,
      sortOrder: 1,
      exercise: SAMPLE_EXERCISE_SUMMARY,
    },
    {
      id: 'bbbb2222-2222-4222-8222-222222222222',
      exerciseId: SECOND_EXERCISE_SUMMARY.id,
      sortOrder: 2,
      exercise: SECOND_EXERCISE_SUMMARY,
    },
  ],
};

const SAMPLE_PACKAGE_SUMMARY: WorkoutPackageSummaryDto = {
  id: '66666666-6666-4666-8666-666666666666',
  packageCode: 'PKG-FULL-14',
  name: 'Full Body Workout',
  slug: 'full-body-workout',
  description: 'Balanced 2-week progressive program.',
  coverMedia: null,
  totalWeeks: 2,
  totalDays: 14,
  totalWorkoutDays: 4,
  totalRestDays: 10,
  totalExercises: 8,
  totalDurationSeconds: 300,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
};

const SAMPLE_PACKAGE_DETAIL: WorkoutPackageDetailDto = {
  ...SAMPLE_PACKAGE_SUMMARY,
  weeks: [
    {
      id: 'eeee1111-1111-4111-8111-111111111111',
      sortOrder: 1,
      weekNumber: 1,
      startDayNumber: 1,
      endDayNumber: 7,
      workoutWeekId: 'cccc3333-3333-4333-8333-333333333333',
      weekName: 'Week 1 - Starter',
      totalDays: 7,
      totalWorkoutDays: 2,
      totalRestDays: 5,
      totalExercises: 4,
      totalDurationSeconds: 150,
      days: [
        {
          id: 'dddd1111-1111-4111-8111-111111111111',
          dayPosition: 1,
          packageDayNumber: 1,
          isRestDay: false,
          workoutDayId: SAMPLE_WORKOUT_DAY_DETAIL.id,
          workoutDay: SAMPLE_WORKOUT_DAY_DETAIL,
        },
        {
          id: 'dddd2222-2222-4222-8222-222222222222',
          dayPosition: 2,
          packageDayNumber: 2,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd3333-3333-4333-8333-333333333333',
          dayPosition: 3,
          packageDayNumber: 3,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd4444-4444-4444-8444-444444444444',
          dayPosition: 4,
          packageDayNumber: 4,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd5555-5555-4555-8555-555555555555',
          dayPosition: 5,
          packageDayNumber: 5,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd6666-6666-4666-8666-666666666666',
          dayPosition: 6,
          packageDayNumber: 6,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd7777-7777-4777-8777-777777777777',
          dayPosition: 7,
          packageDayNumber: 7,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
      ],
    },
    {
      id: 'eeee2222-2222-4222-8222-222222222222',
      sortOrder: 2,
      weekNumber: 2,
      startDayNumber: 8,
      endDayNumber: 14,
      workoutWeekId: 'cccc3333-3333-4333-8333-333333333333',
      weekName: 'Week 1 - Starter',
      totalDays: 7,
      totalWorkoutDays: 2,
      totalRestDays: 5,
      totalExercises: 4,
      totalDurationSeconds: 150,
      days: [
        {
          id: 'dddd1111-1111-4111-8111-111111111111',
          dayPosition: 1,
          packageDayNumber: 8,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd2222-2222-4222-8222-222222222222',
          dayPosition: 2,
          packageDayNumber: 9,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd3333-3333-4333-8333-333333333333',
          dayPosition: 3,
          packageDayNumber: 10,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd4444-4444-4444-8444-444444444444',
          dayPosition: 4,
          packageDayNumber: 11,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd5555-5555-4555-8555-555555555555',
          dayPosition: 5,
          packageDayNumber: 12,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd6666-6666-4666-8666-666666666666',
          dayPosition: 6,
          packageDayNumber: 13,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
        {
          id: 'dddd7777-7777-4777-8777-777777777777',
          dayPosition: 7,
          packageDayNumber: 14,
          isRestDay: true,
          workoutDayId: null,
          workoutDay: null,
        },
      ],
    },
  ],
};

const SAMPLE_WORKOUT_WEEK_SUMMARY: WorkoutWeekSummaryDto = {
  id: 'cccc3333-3333-4333-8333-333333333333',
  name: 'Week 1 - Starter',
  totalDays: 7,
  totalWorkoutDays: 2,
  totalRestDays: 5,
  totalExercises: 4,
  totalDurationSeconds: 150,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
};

const SAMPLE_WORKOUT_WEEK_DETAIL: WorkoutWeekDetailDto = {
  ...SAMPLE_WORKOUT_WEEK_SUMMARY,
  days: [
    {
      id: 'dddd1111-1111-4111-8111-111111111111',
      dayPosition: 1,
      isRestDay: false,
      workoutDayId: SAMPLE_WORKOUT_DAY_SUMMARY.id,
      workoutDay: SAMPLE_WORKOUT_DAY_SUMMARY,
    },
    {
      id: 'dddd2222-2222-4222-8222-222222222222',
      dayPosition: 2,
      isRestDay: true,
      workoutDayId: null,
      workoutDay: null,
    },
    {
      id: 'dddd3333-3333-4333-8333-333333333333',
      dayPosition: 3,
      isRestDay: false,
      workoutDayId: SAMPLE_WORKOUT_DAY_SUMMARY.id,
      workoutDay: SAMPLE_WORKOUT_DAY_SUMMARY,
    },
    {
      id: 'dddd4444-4444-4444-8444-444444444444',
      dayPosition: 4,
      isRestDay: true,
      workoutDayId: null,
      workoutDay: null,
    },
    {
      id: 'dddd5555-5555-4555-8555-555555555555',
      dayPosition: 5,
      isRestDay: true,
      workoutDayId: null,
      workoutDay: null,
    },
    {
      id: 'dddd6666-6666-4666-8666-666666666666',
      dayPosition: 6,
      isRestDay: true,
      workoutDayId: null,
      workoutDay: null,
    },
    {
      id: 'dddd7777-7777-4777-8777-777777777777',
      dayPosition: 7,
      isRestDay: true,
      workoutDayId: null,
      workoutDay: null,
    },
  ],
};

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

describe('All Workout Management Modules Modal CRUD', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListCategories.mockResolvedValue(paginated(SAMPLE_CATEGORIES));
    mockListMuscleGroups.mockResolvedValue(paginated(SAMPLE_MUSCLE_GROUPS));
    mockListEquipment.mockResolvedValue(paginated(SAMPLE_EQUIPMENT));
    mockListExercises.mockResolvedValue(paginated([SAMPLE_EXERCISE_SUMMARY]));
    mockGetExerciseById.mockResolvedValue(SAMPLE_EXERCISE_DETAIL);
    mockGetExerciseUsage.mockResolvedValue({ packages: [] });
    mockListWorkoutDays.mockResolvedValue(paginated([SAMPLE_WORKOUT_DAY_SUMMARY]));
    mockGetWorkoutDayById.mockResolvedValue(SAMPLE_WORKOUT_DAY_DETAIL);
    mockListWorkoutWeeks.mockResolvedValue(paginated([SAMPLE_WORKOUT_WEEK_SUMMARY]));
    mockGetWorkoutWeekById.mockResolvedValue(SAMPLE_WORKOUT_WEEK_DETAIL);
    mockListPackages.mockResolvedValue(paginated([SAMPLE_PACKAGE_SUMMARY]));
    mockGetPackageById.mockResolvedValue(SAMPLE_PACKAGE_DETAIL);
  });

  it('supports 500px Create, View, Edit, and Delete modals for Muscle Groups', async () => {
    renderWithQuery(<MuscleGroupsView />);
    await waitFor(() => {
      expect(screen.getByText('Quadriceps')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add muscle group/i }));
    const createDialog = screen.getByRole('dialog');
    expect(createDialog.className).toContain('sm:max-w-[500px]');
    expect(
      within(createDialog).getByRole('heading', { name: 'Create Muscle Group' }),
    ).toBeInTheDocument();
    expect(
      within(createDialog).getByRole('button', { name: /^create muscle group$/i }),
    ).toBeInTheDocument();

    fireEvent.click(within(createDialog).getByRole('button', { name: /^cancel$/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Quadriceps' }));
    const viewDialog = screen.getByRole('dialog');
    expect(viewDialog.className).toContain('sm:max-w-[500px]');
    expect(within(viewDialog).getByText('Muscle Group Details')).toBeInTheDocument();
    expect(within(viewDialog).getByText('Front thigh extensor group.')).toBeInTheDocument();
    const [closeBtn] = within(viewDialog).getAllByRole('button', { name: /^close$/i });
    fireEvent.click(closeBtn!);

    openRowActionMenu('Quadriceps');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^edit$/i }));
    const editDialog = screen.getByRole('dialog');
    expect(within(editDialog).getByText('Edit Muscle Group')).toBeInTheDocument();
    expect((within(editDialog).getByLabelText(/^name/i) as HTMLInputElement).value).toBe(
      'Quadriceps',
    );
    fireEvent.click(within(editDialog).getByRole('button', { name: /^cancel$/i }));

    openRowActionMenu('Quadriceps');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    expect(screen.getByText('Delete Muscle Group')).toBeInTheDocument();
    mockDeleteMuscleGroup.mockRejectedValueOnce(
      new ApiClientError({
        statusCode: 422,
        code: WORKOUT_ERROR_CODES.MUSCLE_GROUP_IN_USE,
        message: 'Muscle group is referenced.',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(
        screen.getByText(
          /Cannot delete "Quadriceps" because it is associated with 3 exercises and 1 package/i,
        ),
      ).toBeInTheDocument();
    });
  });

  it('supports 500px Create, View, Edit, and Delete modals for Equipment', async () => {
    renderWithQuery(<EquipmentView />);
    await waitFor(() => {
      expect(screen.getByText('Dumbbell')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add equipment/i }));
    const createDialog = screen.getByRole('dialog');
    expect(createDialog.className).toContain('sm:max-w-[500px]');
    expect(
      within(createDialog).getByRole('button', { name: /^create equipment$/i }),
    ).toBeInTheDocument();
    fireEvent.click(within(createDialog).getByRole('button', { name: /^cancel$/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Dumbbell' }));
    const viewDialog = screen.getByRole('dialog');
    expect(within(viewDialog).getByText('Equipment Details')).toBeInTheDocument();
    const [closeBtn] = within(viewDialog).getAllByRole('button', { name: /^close$/i });
    fireEvent.click(closeBtn!);

    openRowActionMenu('Dumbbell');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^edit$/i }));
    expect(screen.getByText('Edit Equipment')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));

    openRowActionMenu('Dumbbell');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    expect(screen.getByText('Delete Equipment')).toBeInTheDocument();
    mockDeleteEquipment.mockRejectedValueOnce(
      new ApiClientError({
        statusCode: 422,
        code: WORKOUT_ERROR_CODES.EQUIPMENT_IN_USE,
        message: 'Equipment is referenced.',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Cannot delete "Dumbbell" because it is associated with 2 exercises/i),
      ).toBeInTheDocument();
    });
  });

  it('supports simplified 7-field Create, View, Edit, and Delete modals for Exercise Library without page navigation', async () => {
    renderWithQuery(<ExercisesListView />);
    await waitFor(() => {
      expect(screen.getByText('Goblet Squat')).toBeInTheDocument();
    });

    // Listing columns: Exercise Image, Exercise Name, Duration, Focus Areas, Actions
    expect(screen.getByText('Exercise Image')).toBeInTheDocument();
    expect(screen.getByText('Exercise Name')).toBeInTheDocument();
    expect(screen.getByText('Duration')).toBeInTheDocument();
    expect(screen.getByText('Focus Areas')).toBeInTheDocument();
    expect(screen.getByText('30s')).toBeInTheDocument();
    expect(screen.getByText('Quadriceps, Glutes')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add exercise/i }));
    const createDialog = screen.getByRole('dialog');
    expect(createDialog.className).toContain('max-h-[90vh]');
    expect(
      within(createDialog).getByRole('heading', { name: 'Create Exercise' }),
    ).toBeInTheDocument();
    expect(
      within(createDialog).getByRole('button', { name: /^create exercise$/i }),
    ).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/exercise name/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/duration \(seconds\)/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/focus areas/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/^instructions$/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/common mistakes/i)).toBeInTheDocument();
    expect(within(createDialog).getByText(/exercise image \/ gif/i)).toBeInTheDocument();
    expect(within(createDialog).getByText(/demonstration video/i)).toBeInTheDocument();
    expect(within(createDialog).queryByLabelText(/exercise code/i)).not.toBeInTheDocument();
    expect(within(createDialog).queryByLabelText(/difficulty/i)).not.toBeInTheDocument();

    mockCreateExercise.mockResolvedValueOnce(SAMPLE_EXERCISE_DETAIL);
    fireEvent.change(within(createDialog).getByLabelText(/exercise name/i), {
      target: { value: 'Jumping Jacks' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/duration \(seconds\)/i), {
      target: { value: '30' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/focus areas/i), {
      target: { value: 'Full Body, Shoulders, Legs' },
    });
    fireEvent.click(within(createDialog).getByRole('button', { name: /^create exercise$/i }));
    await waitFor(() => {
      expect(mockCreateExercise).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Jumping Jacks',
          defaultDurationSeconds: 30,
          focusAreas: 'Full Body, Shoulders, Legs',
        }),
      );
    });
    expect(mockPush).not.toHaveBeenCalled();

    // View Exercise Details modal (with media preview & simplified sections)
    fireEvent.click(screen.getByRole('button', { name: 'Goblet Squat' }));
    const viewDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(
        within(viewDialog).getByText('Hold dumbbell vertically at chest height and squat.'),
      ).toBeInTheDocument();
      expect(within(viewDialog).getByText('Allowing knees to cave inward.')).toBeInTheDocument();
    });
    expect(viewDialog.querySelector('video')).toBeInTheDocument();
    const [closeBtn] = within(viewDialog).getAllByRole('button', { name: /^close$/i });
    fireEvent.click(closeBtn!);

    // Edit Exercise modal prefilled
    openRowActionMenu('Goblet Squat');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^edit$/i }));
    const editDialog = screen.getByRole('dialog');
    expect(within(editDialog).getByText('Edit Exercise')).toBeInTheDocument();
    await waitFor(() => {
      expect((within(editDialog).getByLabelText(/exercise name/i) as HTMLInputElement).value).toBe(
        'Goblet Squat',
      );
      expect((within(editDialog).getByLabelText(/focus areas/i) as HTMLInputElement).value).toBe(
        'Quadriceps, Glutes',
      );
    });
    mockUpdateExercise.mockResolvedValueOnce(SAMPLE_EXERCISE_DETAIL);
    fireEvent.click(within(editDialog).getByRole('button', { name: /^save changes$/i }));
    await waitFor(() => {
      expect(mockUpdateExercise).toHaveBeenCalledTimes(1);
    });
    expect(mockPush).not.toHaveBeenCalled();

    // Delete confirmation
    openRowActionMenu('Goblet Squat');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    expect(screen.getByText('Delete Exercise')).toBeInTheDocument();
    expect(screen.getByText(/want to delete "Goblet Squat"/i)).toBeInTheDocument();
  });

  it('supports simplified Create, Repeated Weeks, Edit, Delete modals and Preview hierarchy for Workout Packages', async () => {
    const { unmount } = renderWithQuery(<PackagesListView />);
    await waitFor(() => {
      expect(screen.getByText('Full Body Workout')).toBeInTheDocument();
    });

    // Simplified columns check
    expect(screen.getByText('Cover Image')).toBeInTheDocument();
    expect(screen.getByText('Package Name')).toBeInTheDocument();
    expect(screen.getByText('Total Weeks')).toBeInTheDocument();
    expect(screen.getByText('Total Days')).toBeInTheDocument();
    expect(screen.getByText('Total Exercises')).toBeInTheDocument();
    expect(screen.getByText('Total Duration')).toBeInTheDocument();
    expect(screen.getByText('5m 0s')).toBeInTheDocument();

    // Create Workout Package modal
    fireEvent.click(screen.getByRole('button', { name: /add workout package/i }));
    const createDialog = screen.getByRole('dialog');
    expect(within(createDialog).getByText('Create Workout Package')).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/package name/i)).toBeInTheDocument();
    expect(within(createDialog).getByLabelText(/description/i)).toBeInTheDocument();
    expect(within(createDialog).getByText('Cover Image')).toBeInTheDocument();
    expect(within(createDialog).getByText('Week Configuration')).toBeInTheDocument();
    // Unnecessary legacy fields must NOT appear
    expect(within(createDialog).queryByLabelText(/package code/i)).not.toBeInTheDocument();
    expect(within(createDialog).queryByLabelText(/difficulty/i)).not.toBeInTheDocument();
    expect(within(createDialog).queryByLabelText(/access tier/i)).not.toBeInTheDocument();
    expect(within(createDialog).queryByLabelText(/primary goal/i)).not.toBeInTheDocument();

    fireEvent.change(within(createDialog).getByLabelText(/package name/i), {
      target: { value: '2-Week Quick Start' },
    });

    // Multi-select Week 1 - Starter twice to verify repeated week support and Day 1-7 / Day 8-14 ranges
    fireEvent.click(within(createDialog).getByRole('button', { name: /week configuration/i }));
    const weekOption = await screen.findByRole('option', { name: /week 1 - starter/i });
    fireEvent.click(weekOption);
    fireEvent.click(within(createDialog).getByRole('button', { name: /add 1 week/i }));

    fireEvent.click(within(createDialog).getByRole('button', { name: /week configuration/i }));
    const weekOptionAgain = await screen.findByRole('option', { name: /week 1 - starter/i });
    fireEvent.click(weekOptionAgain);
    fireEvent.click(within(createDialog).getByRole('button', { name: /add 1 week/i }));

    expect(within(createDialog).getByText('Week 1')).toBeInTheDocument();
    expect(within(createDialog).getByText('Day 1–7')).toBeInTheDocument();
    expect(within(createDialog).getByText('Week 2')).toBeInTheDocument();
    expect(within(createDialog).getByText('Day 8–14')).toBeInTheDocument();
    expect(within(createDialog).getByText('5m 0s')).toBeInTheDocument();

    mockCreatePackage.mockResolvedValueOnce(SAMPLE_PACKAGE_DETAIL);
    fireEvent.click(within(createDialog).getByRole('button', { name: /^create package$/i }));
    await waitFor(() => {
      expect(mockCreatePackage).toHaveBeenCalledWith({
        name: '2-Week Quick Start',
        description: null,
        coverMediaId: null,
        weekIds: [SAMPLE_WORKOUT_WEEK_SUMMARY.id, SAMPLE_WORKOUT_WEEK_SUMMARY.id],
      });
    });
    await waitFor(() => {
      expect(screen.queryByText('Create Workout Package')).not.toBeInTheDocument();
    });

    // Preview action navigates to dedicated preview page
    openRowActionMenu('Full Body Workout');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^preview$/i }));
    expect(mockPush).toHaveBeenCalledWith(
      `/workouts/packages/${SAMPLE_PACKAGE_SUMMARY.id}/preview`,
    );

    // Edit modal prefilled, supports removing one week occurrence and recalculating totals
    openRowActionMenu('Full Body Workout');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^edit$/i }));
    const editDialog = screen.getByRole('dialog');
    expect(within(editDialog).getByText('Edit Workout Package')).toBeInTheDocument();
    await waitFor(() => {
      expect((within(editDialog).getByLabelText(/package name/i) as HTMLInputElement).value).toBe(
        'Full Body Workout',
      );
    });
    fireEvent.click(
      within(editDialog).getByRole('button', {
        name: 'Remove Week 2 (Week 1 - Starter)',
      }),
    );
    expect(within(editDialog).queryByText('Week 2')).not.toBeInTheDocument();
    expect(within(editDialog).getAllByText('2m 30s').length).toBeGreaterThanOrEqual(1);

    mockUpdatePackage.mockResolvedValueOnce(SAMPLE_PACKAGE_DETAIL);
    fireEvent.click(within(editDialog).getByRole('button', { name: /^save changes$/i }));
    await waitFor(() => {
      expect(mockUpdatePackage).toHaveBeenCalledWith(SAMPLE_PACKAGE_SUMMARY.id, {
        name: 'Full Body Workout',
        description: 'Balanced 2-week progressive program.',
        coverMediaId: null,
        weekIds: [SAMPLE_WORKOUT_WEEK_SUMMARY.id],
      });
    });
    await waitFor(() => {
      expect(screen.queryByText('Edit Workout Package')).not.toBeInTheDocument();
    });

    // Delete confirmation preserves referenced weeks/days/exercises
    openRowActionMenu('Full Body Workout');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    expect(screen.getByText('Delete Workout Package')).toBeInTheDocument();
    mockDeletePackage.mockResolvedValueOnce({ deleted: true, id: SAMPLE_PACKAGE_SUMMARY.id });
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(mockDeletePackage).toHaveBeenCalledWith(SAMPLE_PACKAGE_SUMMARY.id);
    });

    unmount();

    // Dedicated Complete Package Preview page hierarchy & read-only Exercise Details popup
    renderWithQuery(<PackagePreviewView packageId={SAMPLE_PACKAGE_DETAIL.id} />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Full Body Workout' })).toBeInTheDocument();
    });

    // Week 1 expanded by default: continuous Day 1 & Rest & Recovery visible; Week 2 collapsed
    expect(screen.getAllByText('Day 1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Rest & Recovery').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Day 8')).not.toBeInTheDocument();

    // Expand Workout Day 1 independently and inspect exercises + click for read-only Exercise Details
    fireEvent.click(screen.getByRole('button', { name: /day 1.*2 exercises/i }));
    expect(screen.getByText('Goblet Squat')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /goblet squat/i }));
    const exerciseDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(
        within(exerciseDialog).getByText('Hold dumbbell vertically at chest height and squat.'),
      ).toBeInTheDocument();
    });
    expect(
      within(exerciseDialog).queryByRole('button', { name: /^edit$/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(exerciseDialog).getAllByRole('button', { name: /^close$/i })[0]!);

    // Expand All expands Week 2 & Day 8..14 as well
    fireEvent.click(screen.getByRole('button', { name: /expand all/i }));
    expect(screen.getByText('Day 8')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /collapse all/i }));
    expect(screen.queryByText('Day 1')).not.toBeInTheDocument();
  }, 15000);

  it('supports Create, View, Edit, Reorder, Duration Calculation, and Delete modals for Workout Days', async () => {
    mockListExercises.mockResolvedValue(
      paginated([SAMPLE_EXERCISE_SUMMARY, SECOND_EXERCISE_SUMMARY]),
    );
    renderWithQuery(<WorkoutDaysListView />);
    await waitFor(() => {
      expect(screen.getByText('Day 1')).toBeInTheDocument();
    });

    expect(screen.getByText('Day Name')).toBeInTheDocument();
    expect(screen.getByText('Total Exercises')).toBeInTheDocument();
    expect(screen.getByText('Total Duration')).toBeInTheDocument();
    expect(screen.getByText('1m 15s')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add workout day/i }));
    const createDialog = screen.getByRole('dialog');
    expect(
      within(createDialog).getByRole('heading', { name: 'Create Workout Day' }),
    ).toBeInTheDocument();

    fireEvent.change(within(createDialog).getByLabelText(/day name/i), {
      target: { value: 'Day 2 - Core' },
    });

    // Batch 1: Open multi-select dropdown (stays open across clicks), pick Goblet Squat + Forearm Plank
    fireEvent.click(within(createDialog).getByLabelText(/^select exercises$/i));
    fireEvent.click(await screen.findByText('Goblet Squat'));
    fireEvent.click(await screen.findByText('Forearm Plank'));
    // Dropdown stays open with removable chips & dynamic button label
    expect(
      within(createDialog).getByLabelText('Remove Goblet Squat from selection'),
    ).toBeInTheDocument();
    expect(within(createDialog).getByRole('button', { name: /add 2 exercises/i })).toBeEnabled();
    expect(screen.getByPlaceholderText('Search Exercise Library...')).toBeInTheDocument();
    fireEvent.click(within(createDialog).getByRole('button', { name: /add 2 exercises/i }));

    // Batch 2: Dropdown cleared, previously added exercises still available -> add Goblet Squat again
    expect(
      within(createDialog).queryByLabelText('Remove Goblet Squat from selection'),
    ).not.toBeInTheDocument();
    expect(within(createDialog).getByRole('button', { name: /^add exercises$/i })).toBeDisabled();
    fireEvent.click(within(createDialog).getByLabelText(/^select exercises$/i));
    fireEvent.click(
      screen.getAllByText('Goblet Squat').find((el) => el.closest('[role="option"]'))!,
    );
    expect(within(createDialog).getByRole('button', { name: /add 1 exercise/i })).toBeEnabled();
    fireEvent.click(within(createDialog).getByRole('button', { name: /add 1 exercise/i }));

    expect(within(createDialog).getByText('Total Exercises: 3')).toBeInTheDocument();
    expect(within(createDialog).getByText('Total Duration: 1m 45s')).toBeInTheDocument();

    // Remove only the first occurrence of Goblet Squat; the second occurrence remains
    fireEvent.click(within(createDialog).getByRole('button', { name: 'Remove 1. Goblet Squat' }));
    expect(within(createDialog).getByText('Total Exercises: 2')).toBeInTheDocument();
    expect(within(createDialog).getByText('Total Duration: 1m 15s')).toBeInTheDocument();

    // Reorder 2. Goblet Squat up so sequence becomes [Goblet Squat, Forearm Plank]
    fireEvent.click(within(createDialog).getByRole('button', { name: 'Move 2. Goblet Squat up' }));

    mockCreateWorkoutDay.mockResolvedValueOnce(SAMPLE_WORKOUT_DAY_DETAIL);
    fireEvent.click(within(createDialog).getByRole('button', { name: /^create workout day$/i }));
    await waitFor(() => {
      expect(mockCreateWorkoutDay).toHaveBeenCalledWith({
        name: 'Day 2 - Core',
        exerciseIds: [SAMPLE_EXERCISE_SUMMARY.id, SECOND_EXERCISE_SUMMARY.id],
      });
    });

    // View Workout Day modal and open Exercise Library details
    fireEvent.click(screen.getByRole('button', { name: 'Day 1' }));
    const viewDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(within(viewDialog).getByText('Goblet Squat')).toBeInTheDocument();
      expect(within(viewDialog).getByText('Forearm Plank')).toBeInTheDocument();
    });
    fireEvent.click(within(viewDialog).getByRole('button', { name: /goblet squat/i }));
    await waitFor(() => {
      expect(mockGetExerciseById).toHaveBeenCalledWith(SAMPLE_EXERCISE_SUMMARY.id);
    });
    // Close nested exercise detail modal and workout day detail modal
    const detailDialogs = screen.getAllByRole('dialog');
    fireEvent.click(
      within(detailDialogs[detailDialogs.length - 1]!).getAllByRole('button', {
        name: /^close$/i,
      })[0]!,
    );
    fireEvent.click(
      within(screen.getByRole('dialog')).getAllByRole('button', { name: /^close$/i })[0]!,
    );

    // Edit Workout Day modal prefilled and allows removing/saving
    openRowActionMenu('Day 1');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^edit$/i }));
    const editDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect((within(editDialog).getByLabelText(/day name/i) as HTMLInputElement).value).toBe(
        'Day 1',
      );
      expect(within(editDialog).getByText('Total Exercises: 2')).toBeInTheDocument();
      expect(within(editDialog).getByText('Total Duration: 1m 15s')).toBeInTheDocument();
    });
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Remove 2. Forearm Plank' }));
    expect(within(editDialog).getByText('Total Exercises: 1')).toBeInTheDocument();
    expect(within(editDialog).getByText('Total Duration: 0m 30s')).toBeInTheDocument();

    // Edit popup also supports multi-select batch adding of repeated exercises
    fireEvent.click(within(editDialog).getByLabelText(/^select exercises$/i));
    fireEvent.click(
      screen.getAllByText('Goblet Squat').find((el) => el.closest('[role="option"]'))!,
    );
    fireEvent.click(
      screen.getAllByText('Forearm Plank').find((el) => el.closest('[role="option"]'))!,
    );
    fireEvent.click(within(editDialog).getByRole('button', { name: /add 2 exercises/i }));
    expect(within(editDialog).getByText('Total Exercises: 3')).toBeInTheDocument();
    expect(within(editDialog).getByText('Total Duration: 1m 45s')).toBeInTheDocument();

    mockUpdateWorkoutDay.mockResolvedValueOnce(SAMPLE_WORKOUT_DAY_DETAIL);
    fireEvent.click(within(editDialog).getByRole('button', { name: /^save changes$/i }));
    await waitFor(() => {
      expect(mockUpdateWorkoutDay).toHaveBeenCalledWith(SAMPLE_WORKOUT_DAY_DETAIL.id, {
        name: 'Day 1',
        exerciseIds: [
          SAMPLE_EXERCISE_SUMMARY.id,
          SAMPLE_EXERCISE_SUMMARY.id,
          SECOND_EXERCISE_SUMMARY.id,
        ],
      });
    });

    // Delete Workout Day confirmation
    openRowActionMenu('Day 1');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    expect(screen.getByText('Delete Workout Day')).toBeInTheDocument();
    expect(screen.getByText(/want to delete "Day 1"/i)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  }, 15000);

  it('supports 7-day Create, View, Edit, Repeated Workout Day selection, and Delete modals for Workout Weeks', async () => {
    renderWithQuery(<WorkoutWeeksListView />);
    await waitFor(() => {
      expect(screen.getByText('Week 1 - Starter')).toBeInTheDocument();
    });

    expect(screen.getByText('Week Name')).toBeInTheDocument();
    expect(screen.getByText('Workout Days')).toBeInTheDocument();
    expect(screen.getByText('Rest Days')).toBeInTheDocument();
    expect(screen.getByText('Total Exercises')).toBeInTheDocument();
    expect(screen.getByText('Total Duration')).toBeInTheDocument();
    expect(screen.getByText('2m 30s')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add workout week/i }));
    const createDialog = screen.getByRole('dialog');
    expect(
      within(createDialog).getByRole('heading', { name: 'Create Workout Week' }),
    ).toBeInTheDocument();

    fireEvent.change(within(createDialog).getByLabelText(/week name/i), {
      target: { value: 'Week 2 - Build' },
    });

    // Submitting without configuring all 7 days shows validation error
    fireEvent.click(within(createDialog).getByRole('button', { name: /^create workout week$/i }));
    await waitFor(() => {
      expect(
        within(createDialog).getByText('Select a Workout Day or Rest Day for Day 1.'),
      ).toBeInTheDocument();
    });
    expect(mockCreateWorkoutWeek).not.toHaveBeenCalled();

    // Assign Day 1 and Day 3 to the same Workout Day ("Day 1") and Day 2,4,5,6,7 to Rest Day
    const assignDay = async (pos: number, optionText: string) => {
      fireEvent.click(within(createDialog).getByRole('button', { name: `Day ${pos} selection` }));
      const matches = await screen.findAllByText(optionText);
      const optionEl = matches.find((el) => el.closest('[role="option"]'))!;
      fireEvent.click(optionEl);
    };

    await assignDay(1, 'Day 1');
    await assignDay(2, 'Rest Day');
    await assignDay(3, 'Day 1');
    await assignDay(4, 'Rest Day');
    await assignDay(5, 'Rest Day');
    await assignDay(6, 'Rest Day');
    await assignDay(7, 'Rest Day');

    expect(within(createDialog).getByText('2m 30s')).toBeInTheDocument();

    mockCreateWorkoutWeek.mockResolvedValueOnce(SAMPLE_WORKOUT_WEEK_DETAIL);
    fireEvent.click(within(createDialog).getByRole('button', { name: /^create workout week$/i }));
    await waitFor(() => {
      expect(mockCreateWorkoutWeek).toHaveBeenCalledWith({
        name: 'Week 2 - Build',
        days: [
          { dayPosition: 1, isRestDay: false, workoutDayId: SAMPLE_WORKOUT_DAY_SUMMARY.id },
          { dayPosition: 2, isRestDay: true, workoutDayId: null },
          { dayPosition: 3, isRestDay: false, workoutDayId: SAMPLE_WORKOUT_DAY_SUMMARY.id },
          { dayPosition: 4, isRestDay: true, workoutDayId: null },
          { dayPosition: 5, isRestDay: true, workoutDayId: null },
          { dayPosition: 6, isRestDay: true, workoutDayId: null },
          { dayPosition: 7, isRestDay: true, workoutDayId: null },
        ],
      });
    });

    // View Workout Week -> click Day 1 workout day -> opens Workout Day details without duplicate data
    fireEvent.click(screen.getByRole('button', { name: 'Week 1 - Starter' }));
    const viewDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect(within(viewDialog).getAllByText('Day 1').length).toBeGreaterThanOrEqual(2);
    });
    fireEvent.click(within(viewDialog).getAllByRole('button', { name: /day 1/i })[0]!);
    await waitFor(() => {
      expect(mockGetWorkoutDayById).toHaveBeenCalledWith(SAMPLE_WORKOUT_DAY_SUMMARY.id);
    });

    // Close nested Workout Day detail modal and Workout Week detail modal
    const dialogs = screen.getAllByRole('dialog');
    fireEvent.click(
      within(dialogs[dialogs.length - 1]!).getAllByRole('button', { name: /^close$/i })[0]!,
    );
    fireEvent.click(
      within(screen.getByRole('dialog')).getAllByRole('button', { name: /^close$/i })[0]!,
    );

    // Edit Workout Week prefilled -> switch Day 3 to Rest Day and save
    openRowActionMenu('Week 1 - Starter');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^edit$/i }));
    const editDialog = screen.getByRole('dialog');
    await waitFor(() => {
      expect((within(editDialog).getByLabelText(/week name/i) as HTMLInputElement).value).toBe(
        'Week 1 - Starter',
      );
      expect(within(editDialog).getByText('2m 30s')).toBeInTheDocument();
    });
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Day 3 selection' }));
    const restOptions = await screen.findAllByText('Rest Day');
    fireEvent.click(restOptions.find((el) => el.closest('[role="option"]'))!);
    expect(within(editDialog).getByText('1m 15s')).toBeInTheDocument();

    mockUpdateWorkoutWeek.mockResolvedValueOnce(SAMPLE_WORKOUT_WEEK_DETAIL);
    fireEvent.click(within(editDialog).getByRole('button', { name: /^save changes$/i }));
    await waitFor(() => {
      expect(mockUpdateWorkoutWeek).toHaveBeenCalledTimes(1);
    });

    // Delete Workout Week confirmation
    openRowActionMenu('Week 1 - Starter');
    fireEvent.click(await screen.findByRole('menuitem', { name: /^delete$/i }));
    expect(screen.getByText('Delete Workout Week')).toBeInTheDocument();
    expect(screen.getByText(/want to delete "Week 1 - Starter"/i)).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  }, 15000);
});
