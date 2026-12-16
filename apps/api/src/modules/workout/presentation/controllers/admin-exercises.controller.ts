import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Optional,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type Request } from 'express';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { ApiStandardErrorResponses } from '@/common/presentation/decorators/api-standard-responses.decorator';
import { AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';
import {
  CurrentAdmin,
  RequireAdminRoles,
} from '@/modules/auth/presentation/decorators/current-admin.decorator';
import { AdminAuthGuard } from '@/modules/auth/presentation/guards/admin-auth.guard';
import { type AuthenticatedAdmin } from '@/modules/auth/presentation/types/authenticated-admin.type';
import { ArchiveExerciseCommand } from '@/modules/workout/application/commands/exercises/archive-exercise/archive-exercise.command';
import { type ArchiveExerciseResult } from '@/modules/workout/application/commands/exercises/archive-exercise/archive-exercise.result';
import { CreateExerciseCommand } from '@/modules/workout/application/commands/exercises/create-exercise/create-exercise.command';
import { type CreateExerciseResult } from '@/modules/workout/application/commands/exercises/create-exercise/create-exercise.result';
import { DeleteExerciseCommand } from '@/modules/workout/application/commands/exercises/delete-exercise/delete-exercise.command';
import { type DeleteExerciseResult } from '@/modules/workout/application/commands/exercises/delete-exercise/delete-exercise.result';
import { DuplicateExerciseCommand } from '@/modules/workout/application/commands/exercises/duplicate-exercise/duplicate-exercise.command';
import { type DuplicateExerciseResult } from '@/modules/workout/application/commands/exercises/duplicate-exercise/duplicate-exercise.result';
import { PublishExerciseCommand } from '@/modules/workout/application/commands/exercises/publish-exercise/publish-exercise.command';
import { type PublishExerciseResult } from '@/modules/workout/application/commands/exercises/publish-exercise/publish-exercise.result';
import { RestoreExerciseCommand } from '@/modules/workout/application/commands/exercises/restore-exercise/restore-exercise.command';
import { type RestoreExerciseResult } from '@/modules/workout/application/commands/exercises/restore-exercise/restore-exercise.result';
import { SetExerciseAlternativesCommand } from '@/modules/workout/application/commands/exercises/set-exercise-alternatives/set-exercise-alternatives.command';
import { type SetExerciseAlternativesResult } from '@/modules/workout/application/commands/exercises/set-exercise-alternatives/set-exercise-alternatives.result';
import { UnpublishExerciseCommand } from '@/modules/workout/application/commands/exercises/unpublish-exercise/unpublish-exercise.command';
import { type UnpublishExerciseResult } from '@/modules/workout/application/commands/exercises/unpublish-exercise/unpublish-exercise.result';
import { UpdateExerciseCommand } from '@/modules/workout/application/commands/exercises/update-exercise/update-exercise.command';
import { type UpdateExerciseResult } from '@/modules/workout/application/commands/exercises/update-exercise/update-exercise.result';
import { GetExerciseQuery } from '@/modules/workout/application/queries/exercises/get-exercise/get-exercise.query';
import { type GetExerciseResult } from '@/modules/workout/application/queries/exercises/get-exercise/get-exercise.result';
import { GetExerciseUsageQuery } from '@/modules/workout/application/queries/exercises/get-exercise-usage/get-exercise-usage.query';
import { type GetExerciseUsageResult } from '@/modules/workout/application/queries/exercises/get-exercise-usage/get-exercise-usage.result';
import { ListExercisesQuery } from '@/modules/workout/application/queries/exercises/list-exercises/list-exercises.query';
import { type ListExercisesResult } from '@/modules/workout/application/queries/exercises/list-exercises/list-exercises.result';
import {
  type ContentPublishStatus,
  type ExerciseTrackingMode,
  type MuscleGroupRole,
  type WorkoutDifficulty,
  type WorkoutLocation,
} from '@/modules/workout/domain/enums/workout.enums';
import {
  CreateExerciseRequestDto,
  ExerciseIdParamsDto,
  ListExercisesQueryDto,
  SetExerciseAlternativesRequestDto,
  UpdateExerciseRequestDto,
} from '@/modules/workout/presentation/dto/workout-exercise.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

@ApiTags('Exercises')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/exercises')
export class AdminExercisesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List exercises with rich taxonomy & tracking mode filters' })
  async list(@Query() query: ListExercisesQueryDto): Promise<ListExercisesResult> {
    return this.queryBus.execute<ListExercisesQuery, ListExercisesResult>(
      new ListExercisesQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        status: query.status as ContentPublishStatus | undefined,
        difficulty: query.difficulty as WorkoutDifficulty | undefined,
        trackingMode: query.trackingMode as ExerciseTrackingMode | undefined,
        location: query.location as WorkoutLocation | undefined,
        categoryId: query.categoryId,
        muscleGroupId: query.muscleGroupId,
        equipmentId: query.equipmentId,
        bodyweightOnly: query.bodyweightOnly,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get detailed exercise definition' })
  async getById(@Param() params: ExerciseIdParamsDto): Promise<GetExerciseResult> {
    return this.queryBus.execute<GetExerciseQuery, GetExerciseResult>(
      new GetExerciseQuery(params.id),
    );
  }

  @Get(':id/usage')
  @ApiOperation({ summary: 'List workout packages and days referencing this exercise' })
  async getUsage(@Param() params: ExerciseIdParamsDto): Promise<GetExerciseUsageResult> {
    return this.queryBus.execute<GetExerciseUsageQuery, GetExerciseUsageResult>(
      new GetExerciseUsageQuery(params.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a reusable exercise in the Exercise Library' })
  async create(
    @Body() body: CreateExerciseRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateExerciseResult> {
    return this.commandBus.execute<CreateExerciseCommand, CreateExerciseResult>(
      new CreateExerciseCommand({
        exerciseCode: body.exerciseCode,
        name: body.name,
        slug: body.slug,
        shortDescription: body.shortDescription,
        description: body.description,
        categoryLabel: body.categoryLabel,
        targetMusclesLabel: body.targetMusclesLabel,
        equipmentLabel: body.equipmentLabel,
        focusAreas: body.focusAreas,
        difficulty: body.difficulty as WorkoutDifficulty,
        locations: body.locations as WorkoutLocation[],
        trackingMode: body.trackingMode as ExerciseTrackingMode,
        howToPerform: body.howToPerform,
        commonMistakes: body.commonMistakes,
        instructions: body.instructions,
        safetyNotes: body.safetyNotes,
        thumbnailMediaId: body.thumbnailMediaId,
        videoMediaId: body.videoMediaId,
        publishImmediately: body.publishImmediately,
        defaultSets: body.defaultSets,
        defaultRepsMin: body.defaultRepsMin,
        defaultRepsMax: body.defaultRepsMax,
        defaultWeightKg: body.defaultWeightKg,
        defaultDurationSeconds: body.defaultDurationSeconds,
        defaultDistanceMeters: body.defaultDistanceMeters,
        defaultRestSeconds: body.defaultRestSeconds,
        defaultTempo: body.defaultTempo,
        categoryIds: body.categoryIds,
        muscleGroups: body.muscleGroups.map((m) => ({
          muscleGroupId: m.muscleGroupId,
          role: m.role as MuscleGroupRole,
        })),
        equipmentIds: body.equipmentIds,
        alternatives: body.alternatives,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an exercise' })
  async update(
    @Param() params: ExerciseIdParamsDto,
    @Body() body: UpdateExerciseRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateExerciseResult> {
    return this.commandBus.execute<UpdateExerciseCommand, UpdateExerciseResult>(
      new UpdateExerciseCommand({
        id: params.id,
        exerciseCode: body.exerciseCode,
        name: body.name,
        slug: body.slug,
        shortDescription: body.shortDescription,
        description: body.description,
        categoryLabel: body.categoryLabel,
        targetMusclesLabel: body.targetMusclesLabel,
        equipmentLabel: body.equipmentLabel,
        focusAreas: body.focusAreas,
        difficulty: body.difficulty as WorkoutDifficulty | undefined,
        locations: body.locations as WorkoutLocation[] | undefined,
        trackingMode: body.trackingMode as ExerciseTrackingMode | undefined,
        howToPerform: body.howToPerform,
        commonMistakes: body.commonMistakes,
        instructions: body.instructions,
        safetyNotes: body.safetyNotes,
        thumbnailMediaId: body.thumbnailMediaId,
        videoMediaId: body.videoMediaId,
        defaultSets: body.defaultSets,
        defaultRepsMin: body.defaultRepsMin,
        defaultRepsMax: body.defaultRepsMax,
        defaultWeightKg: body.defaultWeightKg,
        defaultDurationSeconds: body.defaultDurationSeconds,
        defaultDistanceMeters: body.defaultDistanceMeters,
        defaultRestSeconds: body.defaultRestSeconds,
        defaultTempo: body.defaultTempo,
        categoryIds: body.categoryIds,
        muscleGroups: body.muscleGroups?.map((m) => ({
          muscleGroupId: m.muscleGroupId,
          role: m.role as MuscleGroupRole,
        })),
        equipmentIds: body.equipmentIds,
        alternatives: body.alternatives,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Put(':id/alternatives')
  @ApiOperation({ summary: 'Configure alternative/substitute exercises' })
  async setAlternatives(
    @Param() params: ExerciseIdParamsDto,
    @Body() body: SetExerciseAlternativesRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<SetExerciseAlternativesResult> {
    return this.commandBus.execute<SetExerciseAlternativesCommand, SetExerciseAlternativesResult>(
      new SetExerciseAlternativesCommand({
        exerciseId: params.id,
        alternatives: body.alternatives,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish an exercise' })
  async publish(
    @Param() params: ExerciseIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<PublishExerciseResult> {
    return this.commandBus.execute<PublishExerciseCommand, PublishExerciseResult>(
      new PublishExerciseCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unpublish an exercise back to draft' })
  async unpublish(
    @Param() params: ExerciseIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UnpublishExerciseResult> {
    return this.commandBus.execute<UnpublishExerciseCommand, UnpublishExerciseResult>(
      new UnpublishExerciseCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive an exercise' })
  async archive(
    @Param() params: ExerciseIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<ArchiveExerciseResult> {
    return this.commandBus.execute<ArchiveExerciseCommand, ArchiveExerciseResult>(
      new ArchiveExerciseCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore an archived exercise to draft' })
  async restore(
    @Param() params: ExerciseIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<RestoreExerciseResult> {
    return this.commandBus.execute<RestoreExerciseCommand, RestoreExerciseResult>(
      new RestoreExerciseCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/duplicate')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Duplicate an exercise as a new draft' })
  async duplicate(
    @Param() params: ExerciseIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DuplicateExerciseResult> {
    return this.commandBus.execute<DuplicateExerciseCommand, DuplicateExerciseResult>(
      new DuplicateExerciseCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an unreferenced exercise' })
  async delete(
    @Param() params: ExerciseIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteExerciseResult> {
    return this.commandBus.execute<DeleteExerciseCommand, DeleteExerciseResult>(
      new DeleteExerciseCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
