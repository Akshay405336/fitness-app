'use client';

import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  Coffee,
  Dumbbell,
  Edit,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { HeaderBreadcrumbs } from '@/components/layout/header-breadcrumbs';
import { PageContainer } from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ROUTES } from '@/config/routes.config';
import { getApiErrorMessage } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';

import { useWorkoutPackageDetailQuery } from '../hooks/use-workout-packages';
import { formatDurationSeconds, formatMinutesAndSeconds } from '../utils/workout-labels';
import { ExerciseDetailDialog } from './exercise-dialogs';
import { PackageFormDialog } from './package-dialogs';

export function PackagePreviewView({ packageId }: { packageId: string }) {
  const detailQuery = useWorkoutPackageDetailQuery(packageId);
  const pkg = detailQuery.data;

  // Null means default state: first week expanded, workout days collapsed until user toggles.
  const [expandedWeekIds, setExpandedWeekIds] = useState<Set<string> | null>(null);
  const [expandedDayKeys, setExpandedDayKeys] = useState<Set<string>>(() => new Set());
  const [editOpen, setEditOpen] = useState(false);
  const [viewingExerciseId, setViewingExerciseId] = useState<string | null>(null);

  const effectiveExpandedWeekIds = useMemo(() => {
    if (expandedWeekIds !== null) return expandedWeekIds;
    return pkg?.weeks[0] ? new Set([pkg.weeks[0].id]) : new Set<string>();
  }, [expandedWeekIds, pkg]);

  const toggleWeek = (weekOccurrenceId: string) => {
    setExpandedWeekIds((prev) => {
      const base =
        prev !== null
          ? new Set(prev)
          : pkg?.weeks[0]
            ? new Set([pkg.weeks[0].id])
            : new Set<string>();
      if (base.has(weekOccurrenceId)) {
        base.delete(weekOccurrenceId);
      } else {
        base.add(weekOccurrenceId);
      }
      return base;
    });
  };

  const toggleDay = (dayKey: string) => {
    setExpandedDayKeys((prev) => {
      const next = new Set(prev);
      if (next.has(dayKey)) {
        next.delete(dayKey);
      } else {
        next.add(dayKey);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    if (!pkg) return;
    setExpandedWeekIds(new Set(pkg.weeks.map((week) => week.id)));
    const dayKeys: string[] = [];
    for (const week of pkg.weeks) {
      for (const day of week.days) {
        if (!day.isRestDay && day.workoutDay) {
          dayKeys.push(`${week.id}:${day.id}`);
        }
      }
    }
    setExpandedDayKeys(new Set(dayKeys));
  };

  const handleCollapseAll = () => {
    setExpandedWeekIds(new Set());
    setExpandedDayKeys(new Set());
  };

  if (detailQuery.isLoading) {
    return (
      <PageContainer>
        <LoadingState rows={7} />
      </PageContainer>
    );
  }

  if (detailQuery.isError || !pkg) {
    return (
      <PageContainer>
        <ErrorState
          title="Unable to load workout package"
          description={detailQuery.error ? getApiErrorMessage(detailQuery.error) : 'Not found'}
          onRetry={() => void detailQuery.refetch()}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-6">
      <HeaderBreadcrumbs
        items={[
          { label: 'Dashboard', href: ROUTES.DASHBOARD },
          { label: 'Workout Packages', href: ROUTES.WORKOUT_PACKAGES },
          { label: 'Package Preview' },
        ]}
      />

      {/* Package Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              {pkg.coverMedia ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pkg.coverMedia.accessUrl}
                  alt={pkg.name}
                  className="h-28 w-44 shrink-0 rounded-lg border border-border object-cover"
                />
              ) : (
                <div className="flex h-28 w-44 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
                  <CalendarDays className="h-8 w-8" aria-hidden="true" />
                </div>
              )}

              <div className="min-w-0 space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">{pkg.name}</h1>
                {pkg.description ? (
                  <p className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {pkg.description}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">No package description added.</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button variant="outline" asChild>
                <Link href={ROUTES.WORKOUT_PACKAGES}>
                  <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Back
                </Link>
              </Button>
              <Button type="button" onClick={() => setEditOpen(true)}>
                <Edit className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Edit Package
              </Button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-4 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Total Weeks</p>
              <p className="mt-0.5 text-lg font-semibold text-foreground">{pkg.totalWeeks}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Total Days</p>
              <p className="mt-0.5 text-lg font-semibold text-foreground">{pkg.totalDays}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Workout Days</p>
              <p className="mt-0.5 text-lg font-semibold text-foreground">{pkg.totalWorkoutDays}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Rest Days</p>
              <p className="mt-0.5 text-lg font-semibold text-foreground">{pkg.totalRestDays}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Total Exercises</p>
              <p className="mt-0.5 text-lg font-semibold text-foreground">{pkg.totalExercises}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Total Duration</p>
              <p className="mt-0.5 text-lg font-semibold text-foreground">
                {formatMinutesAndSeconds(pkg.totalDurationSeconds)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expand / Collapse Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Programme Schedule Hierarchy</h2>
          <p className="text-xs text-muted-foreground">
            Expand any week and workout day to inspect ordered exercises. Click an exercise for
            complete library details.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleExpandAll}>
            <ChevronsUpDown className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Expand All
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleCollapseAll}>
            <ChevronsDownUp className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Collapse All
          </Button>
        </div>
      </div>

      {/* Week-Level Hierarchy */}
      {pkg.weeks.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No weeks configured for this workout package yet. Click Edit Package to add Workout
            Weeks.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {pkg.weeks.map((week) => {
            const isWeekExpanded = effectiveExpandedWeekIds.has(week.id);

            return (
              <Card key={week.id} className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isWeekExpanded}
                  onClick={() => toggleWeek(week.id)}
                  className="flex w-full items-center justify-between gap-4 bg-card px-5 py-4 text-left transition-colors hover:bg-muted/30"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {isWeekExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : (
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                    <Badge variant="default" className="shrink-0">
                      Week {week.weekNumber}
                    </Badge>
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-foreground">
                        {week.weekName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Day {week.startDayNumber}–{week.endDayNumber}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
                    <Badge variant="secondary">{week.totalWorkoutDays} Workout Days</Badge>
                    <Badge variant="outline">{week.totalRestDays} Rest Days</Badge>
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {formatMinutesAndSeconds(week.totalDurationSeconds)}
                    </Badge>
                  </div>
                </button>

                {isWeekExpanded ? (
                  <div className="space-y-2.5 border-t border-border bg-muted/10 p-4 sm:pl-10">
                    {week.days.map((day) => {
                      const dayKey = `${week.id}:${day.id}`;
                      const isDayExpanded = expandedDayKeys.has(dayKey);

                      if (day.isRestDay || !day.workoutDay) {
                        return (
                          <div
                            key={dayKey}
                            className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3"
                          >
                            <div className="flex items-center gap-3">
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                <Coffee className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-foreground">
                                    Day {day.packageDayNumber}
                                  </span>
                                  <Badge variant="secondary">Rest Day</Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">Rest &amp; Recovery</p>
                              </div>
                            </div>
                            <span className="text-xs text-muted-foreground">0 exercises · 0s</span>
                          </div>
                        );
                      }

                      const workoutDay = day.workoutDay;

                      return (
                        <div
                          key={dayKey}
                          className="overflow-hidden rounded-lg border border-border bg-card"
                        >
                          <button
                            type="button"
                            aria-expanded={isDayExpanded}
                            onClick={() => toggleDay(dayKey)}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {isDayExpanded ? (
                                <ChevronDown
                                  className="h-4 w-4 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronRight
                                  className="h-4 w-4 shrink-0 text-muted-foreground"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                                <Dumbbell className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-primary">
                                  Day {day.packageDayNumber}
                                </p>
                                <p className="truncate text-sm font-medium text-foreground">
                                  {workoutDay.name}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                              <span>{workoutDay.totalExercises} exercises</span>
                              <span>·</span>
                              <span className="font-medium text-foreground">
                                {formatMinutesAndSeconds(workoutDay.totalDurationSeconds)}
                              </span>
                            </div>
                          </button>

                          {isDayExpanded ? (
                            <div className="space-y-2 border-t border-border bg-background/60 p-3 sm:pl-12">
                              {workoutDay.exercises.length === 0 ? (
                                <p className="py-2 text-center text-xs text-muted-foreground">
                                  No exercises assigned to this workout day.
                                </p>
                              ) : (
                                workoutDay.exercises.map((item, exIdx) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setViewingExerciseId(item.exercise.id)}
                                    className={cn(
                                      'flex w-full items-center justify-between gap-3 rounded-md border border-border bg-card p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/40',
                                    )}
                                  >
                                    <div className="flex min-w-0 items-center gap-3">
                                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                                        {exIdx + 1}
                                      </span>
                                      {item.exercise.thumbnailMedia ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={item.exercise.thumbnailMedia.accessUrl}
                                          alt={item.exercise.name}
                                          className="h-10 w-10 shrink-0 rounded border border-border object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border bg-muted text-muted-foreground">
                                          <Dumbbell className="h-4 w-4" aria-hidden="true" />
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-foreground">
                                          {item.exercise.name}
                                        </p>
                                        {item.exercise.focusAreas ? (
                                          <p className="truncate text-xs text-muted-foreground">
                                            {item.exercise.focusAreas}
                                          </p>
                                        ) : null}
                                      </div>
                                    </div>

                                    <Badge variant="outline" className="shrink-0">
                                      {formatDurationSeconds(item.exercise.defaultDurationSeconds)}
                                    </Badge>
                                  </button>
                                ))
                              )}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <PackageFormDialog
        open={editOpen}
        packageId={pkg.id}
        onOpenChange={(open) => setEditOpen(open)}
      />

      <ExerciseDetailDialog
        open={Boolean(viewingExerciseId)}
        exerciseId={viewingExerciseId}
        onOpenChange={(open) => {
          if (!open) setViewingExerciseId(null);
        }}
      />
    </PageContainer>
  );
}
