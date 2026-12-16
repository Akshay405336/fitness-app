import { ROUTES } from '@/config/routes.config';

import { type BreadcrumbNode } from './page-breadcrumbs';

const STATIC_ROUTE_BREADCRUMBS: Record<string, BreadcrumbNode[]> = {
  [ROUTES.DASHBOARD]: [{ label: 'Overview' }, { label: 'Dashboard' }],
  [ROUTES.ACCOUNT_SECURITY]: [{ label: 'Account' }, { label: 'Security' }],
  [ROUTES.EXERCISE_CATEGORIES]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Workout Management' },
    { label: 'Workout Categories' },
  ],
  [ROUTES.MUSCLE_GROUPS]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Workout Management' },
    { label: 'Muscle Groups' },
  ],
  [ROUTES.EQUIPMENT]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Workout Management' },
    { label: 'Equipment' },
  ],
  [ROUTES.EXERCISES]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Workout Management' },
    { label: 'Exercise Library' },
  ],
  [ROUTES.WORKOUT_DAYS]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Workout Management' },
    { label: 'Workout Days' },
  ],
  [ROUTES.WORKOUT_WEEKS]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Workout Management' },
    { label: 'Workout Weeks' },
  ],
  [ROUTES.WORKOUT_PACKAGES]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Workout Management' },
    { label: 'Workout Packages' },
  ],
  [ROUTES.NUTRIENT_TYPES]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Nutrition Management' },
    { label: 'Nutrients' },
  ],
  [ROUTES.FOOD_LIBRARY]: [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    { label: 'Nutrition Management' },
    { label: 'Food Library' },
  ],
};

function humanizeSegment(segment: string): string {
  return segment
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function resolveRouteBreadcrumbs(pathname: string): BreadcrumbNode[] {
  const cleanPath = pathname !== '/' ? pathname.replace(/\/+$/, '') : pathname;
  const exact = STATIC_ROUTE_BREADCRUMBS[cleanPath];
  if (exact) {
    return exact;
  }

  const segments = cleanPath.split('/').filter(Boolean);

  if (segments[0] === 'workouts' && segments[1] === 'packages' && segments[2]) {
    const base: BreadcrumbNode[] = [
      { label: 'Dashboard', href: ROUTES.DASHBOARD },
      { label: 'Workout Packages', href: ROUTES.WORKOUT_PACKAGES },
    ];
    if (segments[3] === 'preview') {
      return [...base, { label: 'Package Preview' }];
    }
    return base;
  }

  if (segments.length === 0) {
    return [{ label: 'Dashboard' }];
  }

  return [
    { label: 'Dashboard', href: ROUTES.DASHBOARD },
    ...segments.map((seg) => ({ label: humanizeSegment(seg) })),
  ];
}
