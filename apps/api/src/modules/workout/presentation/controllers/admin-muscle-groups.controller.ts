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
import { ArchiveMuscleGroupCommand } from '@/modules/workout/application/commands/muscle-groups/archive-muscle-group/archive-muscle-group.command';
import { type ArchiveMuscleGroupResult } from '@/modules/workout/application/commands/muscle-groups/archive-muscle-group/archive-muscle-group.result';
import { ChangeMuscleGroupStatusCommand } from '@/modules/workout/application/commands/muscle-groups/change-muscle-group-status/change-muscle-group-status.command';
import { type ChangeMuscleGroupStatusResult } from '@/modules/workout/application/commands/muscle-groups/change-muscle-group-status/change-muscle-group-status.result';
import { CreateMuscleGroupCommand } from '@/modules/workout/application/commands/muscle-groups/create-muscle-group/create-muscle-group.command';
import { type CreateMuscleGroupResult } from '@/modules/workout/application/commands/muscle-groups/create-muscle-group/create-muscle-group.result';
import { DeleteMuscleGroupCommand } from '@/modules/workout/application/commands/muscle-groups/delete-muscle-group/delete-muscle-group.command';
import { type DeleteMuscleGroupResult } from '@/modules/workout/application/commands/muscle-groups/delete-muscle-group/delete-muscle-group.result';
import { RestoreMuscleGroupCommand } from '@/modules/workout/application/commands/muscle-groups/restore-muscle-group/restore-muscle-group.command';
import { type RestoreMuscleGroupResult } from '@/modules/workout/application/commands/muscle-groups/restore-muscle-group/restore-muscle-group.result';
import { UpdateMuscleGroupCommand } from '@/modules/workout/application/commands/muscle-groups/update-muscle-group/update-muscle-group.command';
import { type UpdateMuscleGroupResult } from '@/modules/workout/application/commands/muscle-groups/update-muscle-group/update-muscle-group.result';
import { GetMuscleGroupQuery } from '@/modules/workout/application/queries/muscle-groups/get-muscle-group/get-muscle-group.query';
import { type GetMuscleGroupResult } from '@/modules/workout/application/queries/muscle-groups/get-muscle-group/get-muscle-group.result';
import { ListMuscleGroupsQuery } from '@/modules/workout/application/queries/muscle-groups/list-muscle-groups/list-muscle-groups.query';
import { type ListMuscleGroupsResult } from '@/modules/workout/application/queries/muscle-groups/list-muscle-groups/list-muscle-groups.result';
import {
  type BodyRegion,
  type MasterDataStatus,
} from '@/modules/workout/domain/enums/workout.enums';
import {
  ChangeMasterStatusRequestDto,
  CreateMuscleGroupRequestDto,
  ListMuscleGroupsQueryDto,
  UpdateMuscleGroupRequestDto,
  WorkoutMasterIdParamsDto,
} from '@/modules/workout/presentation/dto/workout-master-data.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

@ApiTags('Muscle Groups')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/muscle-groups')
export class AdminMuscleGroupsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List muscle groups with pagination and filters' })
  async list(@Query() query: ListMuscleGroupsQueryDto): Promise<ListMuscleGroupsResult> {
    return this.queryBus.execute<ListMuscleGroupsQuery, ListMuscleGroupsResult>(
      new ListMuscleGroupsQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        status: query.status as MasterDataStatus | undefined,
        bodyRegion: query.bodyRegion as BodyRegion | undefined,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get muscle group details' })
  async getById(@Param() params: WorkoutMasterIdParamsDto): Promise<GetMuscleGroupResult> {
    return this.queryBus.execute<GetMuscleGroupQuery, GetMuscleGroupResult>(
      new GetMuscleGroupQuery(params.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a muscle group' })
  async create(
    @Body() body: CreateMuscleGroupRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateMuscleGroupResult> {
    return this.commandBus.execute<CreateMuscleGroupCommand, CreateMuscleGroupResult>(
      new CreateMuscleGroupCommand({
        name: body.name,
        slug: body.slug,
        bodyRegion: body.bodyRegion as BodyRegion,
        description: body.description,
        displayOrder: body.displayOrder,
        status: body.status as MasterDataStatus,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a muscle group' })
  async update(
    @Param() params: WorkoutMasterIdParamsDto,
    @Body() body: UpdateMuscleGroupRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateMuscleGroupResult> {
    return this.commandBus.execute<UpdateMuscleGroupCommand, UpdateMuscleGroupResult>(
      new UpdateMuscleGroupCommand({
        id: params.id,
        name: body.name,
        slug: body.slug,
        bodyRegion: body.bodyRegion as BodyRegion | undefined,
        description: body.description,
        displayOrder: body.displayOrder,
        status: body.status as MasterDataStatus | undefined,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change muscle group active/inactive status' })
  async changeStatus(
    @Param() params: WorkoutMasterIdParamsDto,
    @Body() body: ChangeMasterStatusRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<ChangeMuscleGroupStatusResult> {
    return this.commandBus.execute<ChangeMuscleGroupStatusCommand, ChangeMuscleGroupStatusResult>(
      new ChangeMuscleGroupStatusCommand({
        id: params.id,
        status: body.status as MasterDataStatus.ACTIVE | MasterDataStatus.INACTIVE,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive a muscle group' })
  async archive(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<ArchiveMuscleGroupResult> {
    return this.commandBus.execute<ArchiveMuscleGroupCommand, ArchiveMuscleGroupResult>(
      new ArchiveMuscleGroupCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore an archived muscle group' })
  async restore(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<RestoreMuscleGroupResult> {
    return this.commandBus.execute<RestoreMuscleGroupCommand, RestoreMuscleGroupResult>(
      new RestoreMuscleGroupCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an unreferenced muscle group' })
  async delete(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteMuscleGroupResult> {
    return this.commandBus.execute<DeleteMuscleGroupCommand, DeleteMuscleGroupResult>(
      new DeleteMuscleGroupCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
