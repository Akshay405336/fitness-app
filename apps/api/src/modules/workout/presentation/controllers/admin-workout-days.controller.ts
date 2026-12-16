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
import { CreateWorkoutDayCommand } from '@/modules/workout/application/commands/days/create-workout-day/create-workout-day.command';
import { type CreateWorkoutDayResult } from '@/modules/workout/application/commands/days/create-workout-day/create-workout-day.result';
import { DeleteWorkoutDayCommand } from '@/modules/workout/application/commands/days/delete-workout-day/delete-workout-day.command';
import { type DeleteWorkoutDayResult } from '@/modules/workout/application/commands/days/delete-workout-day/delete-workout-day.result';
import { UpdateWorkoutDayCommand } from '@/modules/workout/application/commands/days/update-workout-day/update-workout-day.command';
import { type UpdateWorkoutDayResult } from '@/modules/workout/application/commands/days/update-workout-day/update-workout-day.result';
import { GetWorkoutDayQuery } from '@/modules/workout/application/queries/days/get-workout-day/get-workout-day.query';
import { type GetWorkoutDayResult } from '@/modules/workout/application/queries/days/get-workout-day/get-workout-day.result';
import { ListWorkoutDaysQuery } from '@/modules/workout/application/queries/days/list-workout-days/list-workout-days.query';
import { type ListWorkoutDaysResult } from '@/modules/workout/application/queries/days/list-workout-days/list-workout-days.result';
import {
  CreateWorkoutDayRequestDto,
  ListWorkoutDaysQueryDto,
  UpdateWorkoutDayRequestDto,
  WorkoutDayIdParamsDto,
} from '@/modules/workout/presentation/dto/workout-day.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

@ApiTags('Workout Days')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/days')
export class AdminWorkoutDaysController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List workout days with pagination and search' })
  async list(@Query() query: ListWorkoutDaysQueryDto): Promise<ListWorkoutDaysResult> {
    return this.queryBus.execute<ListWorkoutDaysQuery, ListWorkoutDaysResult>(
      new ListWorkoutDaysQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workout day details with ordered exercises' })
  async getById(@Param() params: WorkoutDayIdParamsDto): Promise<GetWorkoutDayResult> {
    return this.queryBus.execute<GetWorkoutDayQuery, GetWorkoutDayResult>(
      new GetWorkoutDayQuery(params.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a workout day referencing Exercise Library exercises' })
  async create(
    @Body() body: CreateWorkoutDayRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateWorkoutDayResult> {
    return this.commandBus.execute<CreateWorkoutDayCommand, CreateWorkoutDayResult>(
      new CreateWorkoutDayCommand({
        name: body.name,
        exerciseIds: body.exerciseIds,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update workout day name or ordered exercise list' })
  async update(
    @Param() params: WorkoutDayIdParamsDto,
    @Body() body: UpdateWorkoutDayRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateWorkoutDayResult> {
    return this.commandBus.execute<UpdateWorkoutDayCommand, UpdateWorkoutDayResult>(
      new UpdateWorkoutDayCommand({
        id: params.id,
        name: body.name,
        exerciseIds: body.exerciseIds,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Replace workout day name or ordered exercise list' })
  async replace(
    @Param() params: WorkoutDayIdParamsDto,
    @Body() body: UpdateWorkoutDayRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateWorkoutDayResult> {
    return this.update(params, body, admin, req);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a workout day' })
  async delete(
    @Param() params: WorkoutDayIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteWorkoutDayResult> {
    return this.commandBus.execute<DeleteWorkoutDayCommand, DeleteWorkoutDayResult>(
      new DeleteWorkoutDayCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
