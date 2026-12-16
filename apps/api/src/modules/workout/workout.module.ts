import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

import { AuthModule } from '@/modules/auth/auth.module';

import { ArchiveCategoryHandler } from './application/commands/categories/archive-category/archive-category.handler';
import { ChangeCategoryStatusHandler } from './application/commands/categories/change-category-status/change-category-status.handler';
import { CreateCategoryHandler } from './application/commands/categories/create-category/create-category.handler';
import { DeleteCategoryHandler } from './application/commands/categories/delete-category/delete-category.handler';
import { RestoreCategoryHandler } from './application/commands/categories/restore-category/restore-category.handler';
import { UpdateCategoryHandler } from './application/commands/categories/update-category/update-category.handler';
import { CreateWorkoutDayHandler } from './application/commands/days/create-workout-day/create-workout-day.handler';
import { DeleteWorkoutDayHandler } from './application/commands/days/delete-workout-day/delete-workout-day.handler';
import { UpdateWorkoutDayHandler } from './application/commands/days/update-workout-day/update-workout-day.handler';
import { ArchiveEquipmentHandler } from './application/commands/equipment/archive-equipment/archive-equipment.handler';
import { ChangeEquipmentStatusHandler } from './application/commands/equipment/change-equipment-status/change-equipment-status.handler';
import { CreateEquipmentHandler } from './application/commands/equipment/create-equipment/create-equipment.handler';
import { DeleteEquipmentHandler } from './application/commands/equipment/delete-equipment/delete-equipment.handler';
import { RestoreEquipmentHandler } from './application/commands/equipment/restore-equipment/restore-equipment.handler';
import { UpdateEquipmentHandler } from './application/commands/equipment/update-equipment/update-equipment.handler';
import { ArchiveExerciseHandler } from './application/commands/exercises/archive-exercise/archive-exercise.handler';
import { CreateExerciseHandler } from './application/commands/exercises/create-exercise/create-exercise.handler';
import { DeleteExerciseHandler } from './application/commands/exercises/delete-exercise/delete-exercise.handler';
import { DuplicateExerciseHandler } from './application/commands/exercises/duplicate-exercise/duplicate-exercise.handler';
import { PublishExerciseHandler } from './application/commands/exercises/publish-exercise/publish-exercise.handler';
import { RestoreExerciseHandler } from './application/commands/exercises/restore-exercise/restore-exercise.handler';
import { SetExerciseAlternativesHandler } from './application/commands/exercises/set-exercise-alternatives/set-exercise-alternatives.handler';
import { UnpublishExerciseHandler } from './application/commands/exercises/unpublish-exercise/unpublish-exercise.handler';
import { UpdateExerciseHandler } from './application/commands/exercises/update-exercise/update-exercise.handler';
import { DeleteMediaHandler } from './application/commands/media/delete-media/delete-media.handler';
import { UploadMediaHandler } from './application/commands/media/upload-media/upload-media.handler';
import { ArchiveMuscleGroupHandler } from './application/commands/muscle-groups/archive-muscle-group/archive-muscle-group.handler';
import { ChangeMuscleGroupStatusHandler } from './application/commands/muscle-groups/change-muscle-group-status/change-muscle-group-status.handler';
import { CreateMuscleGroupHandler } from './application/commands/muscle-groups/create-muscle-group/create-muscle-group.handler';
import { DeleteMuscleGroupHandler } from './application/commands/muscle-groups/delete-muscle-group/delete-muscle-group.handler';
import { RestoreMuscleGroupHandler } from './application/commands/muscle-groups/restore-muscle-group/restore-muscle-group.handler';
import { UpdateMuscleGroupHandler } from './application/commands/muscle-groups/update-muscle-group/update-muscle-group.handler';
import { CreatePackageHandler } from './application/commands/packages/create-package/create-package.handler';
import { DeletePackageHandler } from './application/commands/packages/delete-package/delete-package.handler';
import { UpdatePackageHandler } from './application/commands/packages/update-package/update-package.handler';
import { CreateWorkoutWeekHandler } from './application/commands/weeks/create-workout-week/create-workout-week.handler';
import { DeleteWorkoutWeekHandler } from './application/commands/weeks/delete-workout-week/delete-workout-week.handler';
import { UpdateWorkoutWeekHandler } from './application/commands/weeks/update-workout-week/update-workout-week.handler';
import { MEDIA_CONTENT_PORT } from './application/ports/media-content.port';
import { WORKOUT_AUDIT_LOG_PORT } from './application/ports/workout-audit-log.port';
import { GetCatalogMediaHandler } from './application/queries/catalog/get-catalog-media/get-catalog-media.handler';
import { GetCatalogPackageHandler } from './application/queries/catalog/get-catalog-package/get-catalog-package.handler';
import { ListCatalogPackagesHandler } from './application/queries/catalog/list-catalog-packages/list-catalog-packages.handler';
import { GetCategoryHandler } from './application/queries/categories/get-category/get-category.handler';
import { ListCategoriesHandler } from './application/queries/categories/list-categories/list-categories.handler';
import { GetWorkoutDayHandler } from './application/queries/days/get-workout-day/get-workout-day.handler';
import { ListWorkoutDaysHandler } from './application/queries/days/list-workout-days/list-workout-days.handler';
import { GetEquipmentHandler } from './application/queries/equipment/get-equipment/get-equipment.handler';
import { ListEquipmentHandler } from './application/queries/equipment/list-equipment/list-equipment.handler';
import { GetExerciseHandler } from './application/queries/exercises/get-exercise/get-exercise.handler';
import { GetExerciseUsageHandler } from './application/queries/exercises/get-exercise-usage/get-exercise-usage.handler';
import { ListExercisesHandler } from './application/queries/exercises/list-exercises/list-exercises.handler';
import { GetMediaAssetHandler } from './application/queries/media/get-media-asset/get-media-asset.handler';
import { ListMediaAssetsHandler } from './application/queries/media/list-media-assets/list-media-assets.handler';
import { GetMuscleGroupHandler } from './application/queries/muscle-groups/get-muscle-group/get-muscle-group.handler';
import { ListMuscleGroupsHandler } from './application/queries/muscle-groups/list-muscle-groups/list-muscle-groups.handler';
import { GetPackageHandler } from './application/queries/packages/get-package/get-package.handler';
import { ListPackagesHandler } from './application/queries/packages/list-packages/list-packages.handler';
import { GetWorkoutWeekHandler } from './application/queries/weeks/get-workout-week/get-workout-week.handler';
import { ListWorkoutWeeksHandler } from './application/queries/weeks/list-workout-weeks/list-workout-weeks.handler';
import { ExerciseRelationResolver } from './application/services/exercise-relation-resolver';
import { EQUIPMENT_REPOSITORY } from './domain/repositories/equipment.repository';
import { EXERCISE_REPOSITORY } from './domain/repositories/exercise.repository';
import { MEDIA_ASSET_REPOSITORY } from './domain/repositories/media-asset.repository';
import { MUSCLE_GROUP_REPOSITORY } from './domain/repositories/muscle-group.repository';
import { WORKOUT_CATEGORY_REPOSITORY } from './domain/repositories/workout-category.repository';
import { WORKOUT_DAY_REPOSITORY } from './domain/repositories/workout-day.repository';
import { WORKOUT_PACKAGE_REPOSITORY } from './domain/repositories/workout-package.repository';
import { WORKOUT_WEEK_REPOSITORY } from './domain/repositories/workout-week.repository';
import { LocalOrS3MediaContentAdapter } from './infrastructure/adapters/local-or-s3-media-content.adapter';
import { PrismaWorkoutAuditLogAdapter } from './infrastructure/adapters/prisma-workout-audit-log.adapter';
import { PrismaEquipmentRepository } from './infrastructure/persistence/repositories/prisma-equipment.repository';
import { PrismaExerciseRepository } from './infrastructure/persistence/repositories/prisma-exercise.repository';
import { PrismaMediaAssetRepository } from './infrastructure/persistence/repositories/prisma-media-asset.repository';
import { PrismaMuscleGroupRepository } from './infrastructure/persistence/repositories/prisma-muscle-group.repository';
import { PrismaWorkoutCategoryRepository } from './infrastructure/persistence/repositories/prisma-workout-category.repository';
import { PrismaWorkoutDayRepository } from './infrastructure/persistence/repositories/prisma-workout-day.repository';
import { PrismaWorkoutPackageRepository } from './infrastructure/persistence/repositories/prisma-workout-package.repository';
import { PrismaWorkoutWeekRepository } from './infrastructure/persistence/repositories/prisma-workout-week.repository';
import { AdminEquipmentController } from './presentation/controllers/admin-equipment.controller';
import { AdminExercisesController } from './presentation/controllers/admin-exercises.controller';
import { AdminMuscleGroupsController } from './presentation/controllers/admin-muscle-groups.controller';
import { AdminWorkoutCategoriesController } from './presentation/controllers/admin-workout-categories.controller';
import { AdminWorkoutDaysController } from './presentation/controllers/admin-workout-days.controller';
import { AdminWorkoutMediaController } from './presentation/controllers/admin-workout-media.controller';
import { AdminWorkoutPackagesController } from './presentation/controllers/admin-workout-packages.controller';
import { AdminWorkoutWeeksController } from './presentation/controllers/admin-workout-weeks.controller';
import { WorkoutCatalogController } from './presentation/controllers/workout-catalog.controller';

const CommandHandlers = [
  CreateCategoryHandler,
  UpdateCategoryHandler,
  ChangeCategoryStatusHandler,
  ArchiveCategoryHandler,
  RestoreCategoryHandler,
  DeleteCategoryHandler,
  CreateMuscleGroupHandler,
  UpdateMuscleGroupHandler,
  ChangeMuscleGroupStatusHandler,
  ArchiveMuscleGroupHandler,
  RestoreMuscleGroupHandler,
  DeleteMuscleGroupHandler,
  CreateEquipmentHandler,
  UpdateEquipmentHandler,
  ChangeEquipmentStatusHandler,
  ArchiveEquipmentHandler,
  RestoreEquipmentHandler,
  DeleteEquipmentHandler,
  UploadMediaHandler,
  DeleteMediaHandler,
  CreateExerciseHandler,
  UpdateExerciseHandler,
  PublishExerciseHandler,
  UnpublishExerciseHandler,
  ArchiveExerciseHandler,
  RestoreExerciseHandler,
  DuplicateExerciseHandler,
  SetExerciseAlternativesHandler,
  DeleteExerciseHandler,
  CreatePackageHandler,
  UpdatePackageHandler,
  DeletePackageHandler,
  CreateWorkoutDayHandler,
  UpdateWorkoutDayHandler,
  DeleteWorkoutDayHandler,
  CreateWorkoutWeekHandler,
  UpdateWorkoutWeekHandler,
  DeleteWorkoutWeekHandler,
];

const QueryHandlers = [
  ListCategoriesHandler,
  GetCategoryHandler,
  ListMuscleGroupsHandler,
  GetMuscleGroupHandler,
  ListEquipmentHandler,
  GetEquipmentHandler,
  ListMediaAssetsHandler,
  GetMediaAssetHandler,
  ListExercisesHandler,
  GetExerciseHandler,
  GetExerciseUsageHandler,
  ListPackagesHandler,
  GetPackageHandler,
  ListCatalogPackagesHandler,
  GetCatalogPackageHandler,
  GetCatalogMediaHandler,
  ListWorkoutDaysHandler,
  GetWorkoutDayHandler,
  ListWorkoutWeeksHandler,
  GetWorkoutWeekHandler,
];

@Module({
  imports: [CqrsModule, AuthModule],
  controllers: [
    AdminWorkoutCategoriesController,
    AdminMuscleGroupsController,
    AdminEquipmentController,
    AdminWorkoutMediaController,
    AdminExercisesController,
    AdminWorkoutDaysController,
    AdminWorkoutWeeksController,
    AdminWorkoutPackagesController,
    WorkoutCatalogController,
  ],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    ExerciseRelationResolver,
    PrismaWorkoutCategoryRepository,
    PrismaMuscleGroupRepository,
    PrismaEquipmentRepository,
    PrismaMediaAssetRepository,
    PrismaExerciseRepository,
    PrismaWorkoutDayRepository,
    PrismaWorkoutWeekRepository,
    PrismaWorkoutPackageRepository,
    LocalOrS3MediaContentAdapter,
    PrismaWorkoutAuditLogAdapter,
    {
      provide: WORKOUT_CATEGORY_REPOSITORY,
      useExisting: PrismaWorkoutCategoryRepository,
    },
    {
      provide: MUSCLE_GROUP_REPOSITORY,
      useExisting: PrismaMuscleGroupRepository,
    },
    {
      provide: EQUIPMENT_REPOSITORY,
      useExisting: PrismaEquipmentRepository,
    },
    {
      provide: MEDIA_ASSET_REPOSITORY,
      useExisting: PrismaMediaAssetRepository,
    },
    {
      provide: EXERCISE_REPOSITORY,
      useExisting: PrismaExerciseRepository,
    },
    {
      provide: WORKOUT_DAY_REPOSITORY,
      useExisting: PrismaWorkoutDayRepository,
    },
    {
      provide: WORKOUT_WEEK_REPOSITORY,
      useExisting: PrismaWorkoutWeekRepository,
    },
    {
      provide: WORKOUT_PACKAGE_REPOSITORY,
      useExisting: PrismaWorkoutPackageRepository,
    },
    {
      provide: MEDIA_CONTENT_PORT,
      useExisting: LocalOrS3MediaContentAdapter,
    },
    {
      provide: WORKOUT_AUDIT_LOG_PORT,
      useExisting: PrismaWorkoutAuditLogAdapter,
    },
  ],
  exports: [
    WORKOUT_CATEGORY_REPOSITORY,
    MUSCLE_GROUP_REPOSITORY,
    EQUIPMENT_REPOSITORY,
    MEDIA_ASSET_REPOSITORY,
    EXERCISE_REPOSITORY,
    WORKOUT_DAY_REPOSITORY,
    WORKOUT_WEEK_REPOSITORY,
    WORKOUT_PACKAGE_REPOSITORY,
    MEDIA_CONTENT_PORT,
  ],
})
export class WorkoutModule {}
