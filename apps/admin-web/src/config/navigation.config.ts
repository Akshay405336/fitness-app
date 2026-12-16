import {
  Activity,
  Apple,
  BarChart3,
  Bell,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Droplets,
  Dumbbell,
  FileCheck,
  Flame,
  FolderTree,
  LayoutDashboard,
  type LucideIcon,
  Moon,
  Ruler,
  Scale,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';

import { ROUTES } from './routes.config';

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  enabled: boolean;
  hidden?: boolean;
  badge?: string;
}

export interface NavigationGroup {
  id: string;
  label: string;
  items: NavigationItem[];
}

export const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        href: ROUTES.DASHBOARD,
        icon: LayoutDashboard,
        enabled: true,
      },
      {
        id: 'account-security',
        label: 'Account Security',
        href: ROUTES.ACCOUNT_SECURITY,
        icon: ShieldCheck,
        enabled: true,
      },
    ],
  },
  {
    id: 'user-management',
    label: 'User Management',
    items: [
      {
        id: 'mobile-users',
        label: 'Mobile Users',
        href: ROUTES.USERS_MOBILE,
        icon: Users,
        enabled: false,
      },
      {
        id: 'admins',
        label: 'Administrators',
        href: ROUTES.USERS_ADMINS,
        icon: ShieldCheck,
        enabled: false,
      },
      {
        id: 'roles',
        label: 'Roles & Permissions',
        href: ROUTES.ROLES,
        icon: Shield,
        enabled: false,
      },
    ],
  },
  {
    id: 'workout-management',
    label: 'Workout Management',
    items: [
      {
        id: 'exercise-categories',
        label: 'Workout Categories',
        href: ROUTES.EXERCISE_CATEGORIES,
        icon: FolderTree,
        enabled: true,
        hidden: true,
      },
      {
        id: 'muscle-groups',
        label: 'Muscle Groups',
        href: ROUTES.MUSCLE_GROUPS,
        icon: Flame,
        enabled: true,
        hidden: true,
      },
      {
        id: 'equipment',
        label: 'Equipment',
        href: ROUTES.EQUIPMENT,
        icon: Wrench,
        enabled: true,
        hidden: true,
      },
      {
        id: 'exercise-library',
        label: 'Exercise Library',
        href: ROUTES.EXERCISES,
        icon: Dumbbell,
        enabled: true,
      },
      {
        id: 'workout-days',
        label: 'Workout Days',
        href: ROUTES.WORKOUT_DAYS,
        icon: ClipboardList,
        enabled: true,
      },
      {
        id: 'workout-weeks',
        label: 'Workout Weeks',
        href: ROUTES.WORKOUT_WEEKS,
        icon: CalendarRange,
        enabled: true,
      },
      {
        id: 'workout-packages',
        label: 'Workout Packages',
        href: ROUTES.WORKOUT_PACKAGES,
        icon: CalendarDays,
        enabled: true,
      },
      {
        id: 'workout-templates',
        label: 'Workout Templates',
        href: ROUTES.WORKOUT_TEMPLATES,
        icon: ClipboardList,
        enabled: false,
      },
      {
        id: 'workout-programs',
        label: 'Workout Programs',
        href: ROUTES.WORKOUT_PROGRAMS,
        icon: CalendarDays,
        enabled: false,
      },
      {
        id: 'program-enrollments',
        label: 'Program Enrollments',
        href: ROUTES.PROGRAM_ENROLLMENTS,
        icon: UserCheck,
        enabled: false,
      },
      {
        id: 'workout-sessions',
        label: 'Workout Sessions',
        href: ROUTES.WORKOUT_SESSIONS,
        icon: Activity,
        enabled: false,
      },
    ],
  },
  {
    id: 'nutrition-management',
    label: 'Nutrition Management',
    items: [
      {
        id: 'food-categories',
        label: 'Food Categories',
        href: ROUTES.FOOD_CATEGORIES,
        icon: FolderTree,
        enabled: false,
        hidden: true,
      },
      {
        id: 'nutrient-types',
        label: 'Nutrients',
        href: ROUTES.NUTRIENT_TYPES,
        icon: Sparkles,
        enabled: true,
      },
      {
        id: 'serving-units',
        label: 'Serving Units',
        href: ROUTES.SERVING_UNITS,
        icon: Scale,
        enabled: false,
        hidden: true,
      },
      {
        id: 'food-library',
        label: 'Food Library',
        href: ROUTES.FOOD_LIBRARY,
        icon: Apple,
        enabled: true,
      },
      {
        id: 'food-requests',
        label: 'Food Requests',
        href: ROUTES.FOOD_REQUESTS,
        icon: FileCheck,
        enabled: false,
        hidden: true,
      },
      {
        id: 'nutrition-records',
        label: 'Nutrition Records',
        href: ROUTES.NUTRITION_RECORDS,
        icon: Utensils,
        enabled: false,
        hidden: true,
      },
    ],
  },
  {
    id: 'lifestyle-progress',
    label: 'Lifestyle & Progress',
    items: [
      {
        id: 'hydration',
        label: 'Hydration',
        href: ROUTES.HYDRATION,
        icon: Droplets,
        enabled: false,
      },
      {
        id: 'activities',
        label: 'Activities',
        href: ROUTES.ACTIVITIES,
        icon: Activity,
        enabled: false,
      },
      { id: 'sleep', label: 'Sleep', href: ROUTES.SLEEP, icon: Moon, enabled: false },
      { id: 'habits', label: 'Habits', href: ROUTES.HABITS, icon: Sparkles, enabled: false },
      {
        id: 'body-measurements',
        label: 'Body Measurements',
        href: ROUTES.BODY_MEASUREMENTS,
        icon: Ruler,
        enabled: false,
      },
    ],
  },
  {
    id: 'platform',
    label: 'Platform',
    items: [
      {
        id: 'notifications',
        label: 'Notifications',
        href: ROUTES.NOTIFICATIONS,
        icon: Bell,
        enabled: false,
      },
      { id: 'reports', label: 'Reports', href: ROUTES.REPORTS, icon: BarChart3, enabled: false },
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        href: ROUTES.AUDIT_LOGS,
        icon: ClipboardList,
        enabled: false,
      },
      {
        id: 'settings',
        label: 'Application Settings',
        href: ROUTES.SETTINGS,
        icon: Settings,
        enabled: false,
      },
    ],
  },
];
