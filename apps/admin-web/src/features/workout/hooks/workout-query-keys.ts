export const workoutQueryKeys = {
  all: ['workout'] as const,
  categories: () => [...workoutQueryKeys.all, 'categories'] as const,
  categoriesList: (params: Record<string, unknown>) =>
    [...workoutQueryKeys.categories(), 'list', params] as const,
  muscleGroups: () => [...workoutQueryKeys.all, 'muscle-groups'] as const,
  muscleGroupsList: (params: Record<string, unknown>) =>
    [...workoutQueryKeys.muscleGroups(), 'list', params] as const,
  equipment: () => [...workoutQueryKeys.all, 'equipment'] as const,
  equipmentList: (params: Record<string, unknown>) =>
    [...workoutQueryKeys.equipment(), 'list', params] as const,
  media: () => [...workoutQueryKeys.all, 'media'] as const,
  exercises: () => [...workoutQueryKeys.all, 'exercises'] as const,
  exercisesList: (params: Record<string, unknown>) =>
    [...workoutQueryKeys.exercises(), 'list', params] as const,
  exerciseDetail: (id: string) => [...workoutQueryKeys.exercises(), 'detail', id] as const,
  exerciseUsage: (id: string) => [...workoutQueryKeys.exercises(), 'usage', id] as const,
  workoutDays: () => [...workoutQueryKeys.all, 'days'] as const,
  workoutDaysList: (params: Record<string, unknown>) =>
    [...workoutQueryKeys.workoutDays(), 'list', params] as const,
  workoutDayDetail: (id: string) => [...workoutQueryKeys.workoutDays(), 'detail', id] as const,
  workoutWeeks: () => [...workoutQueryKeys.all, 'weeks'] as const,
  workoutWeeksList: (params: Record<string, unknown>) =>
    [...workoutQueryKeys.workoutWeeks(), 'list', params] as const,
  workoutWeekDetail: (id: string) => [...workoutQueryKeys.workoutWeeks(), 'detail', id] as const,
  packages: () => [...workoutQueryKeys.all, 'packages'] as const,
  packagesList: (params: Record<string, unknown>) =>
    [...workoutQueryKeys.packages(), 'list', params] as const,
  packageDetail: (id: string) => [...workoutQueryKeys.packages(), 'detail', id] as const,
  packageValidation: (id: string) => [...workoutQueryKeys.packages(), 'validation', id] as const,
};
