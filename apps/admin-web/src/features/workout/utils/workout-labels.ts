import {
  type BodyRegionDto,
  type ContentPublishStatusDto,
  type ExerciseTrackingModeDto,
  type MasterDataStatusDto,
  type PackageAccessTypeDto,
  type WorkoutDayTypeDto,
  type WorkoutDifficultyDto,
  type WorkoutGoalDto,
  type WorkoutLocationDto,
  type WorkoutPhaseDto,
} from '@fitness/contracts';

import { type StatusVariant } from '@/components/common/status-badge';
import { ApiClientError, getApiErrorMessage } from '@/lib/api/api-error';

export const MASTER_STATUS_OPTIONS: Array<{ label: string; value: MasterDataStatusDto }> = [
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Inactive', value: 'INACTIVE' },
  { label: 'Archived', value: 'ARCHIVED' },
];

export const BODY_REGION_LABELS: Record<BodyRegionDto, string> = {
  UPPER_BODY: 'Upper Body',
  LOWER_BODY: 'Lower Body',
  CORE: 'Core',
  FULL_BODY: 'Full Body',
};

export const DIFFICULTY_LABELS: Record<WorkoutDifficultyDto, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
};

export const LOCATION_LABELS: Record<WorkoutLocationDto, string> = {
  HOME: 'Home',
  GYM: 'Gym',
  OUTDOOR: 'Outdoor',
};

export const TRACKING_MODE_LABELS: Record<ExerciseTrackingModeDto, string> = {
  REPS: 'Reps',
  WEIGHT_AND_REPS: 'Weight + Reps',
  DURATION: 'Duration (Seconds)',
  DISTANCE: 'Distance (Meters)',
  DISTANCE_AND_DURATION: 'Distance + Duration',
};

export const WORKOUT_GOAL_LABELS: Record<WorkoutGoalDto, string> = {
  STRENGTH: 'Strength',
  HYPERTROPHY: 'Hypertrophy',
  FAT_LOSS: 'Fat Loss',
  ENDURANCE: 'Endurance',
  MOBILITY: 'Mobility',
  GENERAL_FITNESS: 'General Fitness',
  ATHLETIC_PERFORMANCE: 'Athletic Performance',
};

export const ACCESS_TYPE_LABELS: Record<PackageAccessTypeDto, string> = {
  FREE: 'Free',
  PREMIUM: 'Premium',
};

export const DAY_TYPE_LABELS: Record<WorkoutDayTypeDto, string> = {
  UNCONFIGURED: 'Unconfigured',
  WORKOUT: 'Workout Day',
  REST: 'Rest Day',
  ACTIVE_RECOVERY: 'Active Recovery',
  ASSESSMENT: 'Assessment',
};

export const WORKOUT_PHASE_LABELS: Record<WorkoutPhaseDto, string> = {
  WARM_UP: 'Warm-up',
  MAIN_WORKOUT: 'Main Workout',
  COOL_DOWN: 'Cool-down',
};

export function getMasterStatusBadge(status: MasterDataStatusDto): {
  label: string;
  variant: StatusVariant;
} {
  switch (status) {
    case 'ACTIVE':
      return { label: 'Active', variant: 'success' };
    case 'INACTIVE':
      return { label: 'Inactive', variant: 'warning' };
    case 'ARCHIVED':
      return { label: 'Archived', variant: 'neutral' };
  }
}

export function getPublishStatusBadge(status: ContentPublishStatusDto): {
  label: string;
  variant: StatusVariant;
} {
  switch (status) {
    case 'PUBLISHED':
      return { label: 'Published', variant: 'success' };
    case 'DRAFT':
      return { label: 'Draft', variant: 'warning' };
    case 'ARCHIVED':
      return { label: 'Archived', variant: 'neutral' };
  }
}

export function slugifyText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatDurationSeconds(seconds: number | null | undefined): string {
  if (seconds == null) return '—';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins}m` : `${mins}m ${rem}s`;
}

export function formatMinutesAndSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}m ${rem}s`;
}

export function formatReferenceUsage(counts: {
  exerciseCount?: number;
  packageCount?: number;
}): string {
  const parts: string[] = [];
  if (counts.exerciseCount && counts.exerciseCount > 0) {
    parts.push(`${counts.exerciseCount} ${counts.exerciseCount === 1 ? 'exercise' : 'exercises'}`);
  }
  if (counts.packageCount && counts.packageCount > 0) {
    parts.push(`${counts.packageCount} ${counts.packageCount === 1 ? 'package' : 'packages'}`);
  }
  return parts.join(' and ');
}

export function resolveConfirmActionErrorMessage(params: {
  error: unknown;
  actionLabel: string;
  itemName: string;
  inUseCode?: string;
  usageText?: string;
}): string {
  const { error, actionLabel, itemName, inUseCode, usageText } = params;
  if (error instanceof ApiClientError && inUseCode && error.code === inUseCode) {
    return usageText
      ? `Cannot delete "${itemName}" because it is associated with ${usageText}. Associated records were not modified—remove those associations or archive it instead.`
      : `Cannot delete "${itemName}" because it is still referenced by existing records. Archive it instead.`;
  }

  return getApiErrorMessage(error, `Unable to ${actionLabel} "${itemName}". Please try again.`);
}
