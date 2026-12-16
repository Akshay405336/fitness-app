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
import { CreateWorkoutWeekCommand } from '@/modules/workout/application/commands/weeks/create-workout-week/create-workout-week.command';
import { type CreateWorkoutWeekResult } from '@/modules/workout/application/commands/weeks/create-workout-week/create-workout-week.result';
import { DeleteWorkoutWeekCommand } from '@/modules/workout/application/commands/weeks/delete-workout-week/delete-workout-week.command';
import { type DeleteWorkoutWeekResult } from '@/modules/workout/application/commands/weeks/delete-workout-week/delete-workout-week.result';
import { UpdateWorkoutWeekCommand } from '@/modules/workout/application/commands/weeks/update-workout-week/update-workout-week.command';
import { type UpdateWorkoutWeekResult } from '@/modules/workout/application/commands/weeks/update-workout-week/update-workout-week.result';
import { GetWorkoutWeekQuery } from '@/modules/workout/application/queries/weeks/get-workout-week/get-workout-week.query';
import { type GetWorkoutWeekResult } from '@/modules/workout/application/queries/weeks/get-workout-week/get-workout-week.result';
import { ListWorkoutWeeksQuery } from '@/modules/workout/application/queries/weeks/list-workout-weeks/list-workout-weeks.query';
import { type ListWorkoutWeeksResult } from '@/modules/workout/application/queries/weeks/list-workout-weeks/list-workout-weeks.result';
import {
  CreateWorkoutWeekRequestDto,
  ListWorkoutWeeksQueryDto,
  UpdateWorkoutWeekRequestDto,
  WorkoutWeekIdParamsDto,
} from '@/modules/workout/presentation/dto/workout-week.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

@ApiTags('Workout Weeks')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/weeks')
export class AdminWorkoutWeeksController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List workout weeks with pagination and search' })
  async list(@Query() query: ListWorkoutWeeksQueryDto): Promise<ListWorkoutWeeksResult> {
    return this.queryBus.execute<ListWorkoutWeeksQuery, ListWorkoutWeeksResult>(
      new ListWorkoutWeeksQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get 7-day workout week details' })
  async getById(@Param() params: WorkoutWeekIdParamsDto): Promise<GetWorkoutWeekResult> {
    return this.queryBus.execute<GetWorkoutWeekQuery, GetWorkoutWeekResult>(
      new GetWorkoutWeekQuery(params.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a 7-day workout week referencing existing workout days' })
  async create(
    @Body() body: CreateWorkoutWeekRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateWorkoutWeekResult> {
    return this.commandBus.execute<CreateWorkoutWeekCommand, CreateWorkoutWeekResult>(
      new CreateWorkoutWeekCommand({
        name: body.name,
        days: body.days,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update workout week name or 7-day schedule' })
  async update(
    @Param() params: WorkoutWeekIdParamsDto,
    @Body() body: UpdateWorkoutWeekRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateWorkoutWeekResult> {
    return this.commandBus.execute<UpdateWorkoutWeekCommand, UpdateWorkoutWeekResult>(
      new UpdateWorkoutWeekCommand({
        id: params.id,
        name: body.name,
        days: body.days,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Replace workout week name or 7-day schedule' })
  async replace(
    @Param() params: WorkoutWeekIdParamsDto,
    @Body() body: UpdateWorkoutWeekRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateWorkoutWeekResult> {
    return this.update(params, body, admin, req);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a workout week' })
  async delete(
    @Param() params: WorkoutWeekIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteWorkoutWeekResult> {
    return this.commandBus.execute<DeleteWorkoutWeekCommand, DeleteWorkoutWeekResult>(
      new DeleteWorkoutWeekCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
