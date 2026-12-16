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
import { ArchiveEquipmentCommand } from '@/modules/workout/application/commands/equipment/archive-equipment/archive-equipment.command';
import { type ArchiveEquipmentResult } from '@/modules/workout/application/commands/equipment/archive-equipment/archive-equipment.result';
import { ChangeEquipmentStatusCommand } from '@/modules/workout/application/commands/equipment/change-equipment-status/change-equipment-status.command';
import { type ChangeEquipmentStatusResult } from '@/modules/workout/application/commands/equipment/change-equipment-status/change-equipment-status.result';
import { CreateEquipmentCommand } from '@/modules/workout/application/commands/equipment/create-equipment/create-equipment.command';
import { type CreateEquipmentResult } from '@/modules/workout/application/commands/equipment/create-equipment/create-equipment.result';
import { DeleteEquipmentCommand } from '@/modules/workout/application/commands/equipment/delete-equipment/delete-equipment.command';
import { type DeleteEquipmentResult } from '@/modules/workout/application/commands/equipment/delete-equipment/delete-equipment.result';
import { RestoreEquipmentCommand } from '@/modules/workout/application/commands/equipment/restore-equipment/restore-equipment.command';
import { type RestoreEquipmentResult } from '@/modules/workout/application/commands/equipment/restore-equipment/restore-equipment.result';
import { UpdateEquipmentCommand } from '@/modules/workout/application/commands/equipment/update-equipment/update-equipment.command';
import { type UpdateEquipmentResult } from '@/modules/workout/application/commands/equipment/update-equipment/update-equipment.result';
import { GetEquipmentQuery } from '@/modules/workout/application/queries/equipment/get-equipment/get-equipment.query';
import { type GetEquipmentResult } from '@/modules/workout/application/queries/equipment/get-equipment/get-equipment.result';
import { ListEquipmentQuery } from '@/modules/workout/application/queries/equipment/list-equipment/list-equipment.query';
import { type ListEquipmentResult } from '@/modules/workout/application/queries/equipment/list-equipment/list-equipment.result';
import { type MasterDataStatus } from '@/modules/workout/domain/enums/workout.enums';
import {
  ChangeMasterStatusRequestDto,
  CreateEquipmentRequestDto,
  ListEquipmentQueryDto,
  UpdateEquipmentRequestDto,
  WorkoutMasterIdParamsDto,
} from '@/modules/workout/presentation/dto/workout-master-data.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

@ApiTags('Equipment')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/equipment')
export class AdminEquipmentController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List equipment items with pagination and filters' })
  async list(@Query() query: ListEquipmentQueryDto): Promise<ListEquipmentResult> {
    return this.queryBus.execute<ListEquipmentQuery, ListEquipmentResult>(
      new ListEquipmentQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        status: query.status as MasterDataStatus | undefined,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get equipment item details' })
  async getById(@Param() params: WorkoutMasterIdParamsDto): Promise<GetEquipmentResult> {
    return this.queryBus.execute<GetEquipmentQuery, GetEquipmentResult>(
      new GetEquipmentQuery(params.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an equipment item' })
  async create(
    @Body() body: CreateEquipmentRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateEquipmentResult> {
    return this.commandBus.execute<CreateEquipmentCommand, CreateEquipmentResult>(
      new CreateEquipmentCommand({
        name: body.name,
        slug: body.slug,
        description: body.description,
        displayOrder: body.displayOrder,
        status: body.status as MasterDataStatus,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an equipment item' })
  async update(
    @Param() params: WorkoutMasterIdParamsDto,
    @Body() body: UpdateEquipmentRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateEquipmentResult> {
    return this.commandBus.execute<UpdateEquipmentCommand, UpdateEquipmentResult>(
      new UpdateEquipmentCommand({
        id: params.id,
        name: body.name,
        slug: body.slug,
        description: body.description,
        displayOrder: body.displayOrder,
        status: body.status as MasterDataStatus | undefined,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change equipment active/inactive status' })
  async changeStatus(
    @Param() params: WorkoutMasterIdParamsDto,
    @Body() body: ChangeMasterStatusRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<ChangeEquipmentStatusResult> {
    return this.commandBus.execute<ChangeEquipmentStatusCommand, ChangeEquipmentStatusResult>(
      new ChangeEquipmentStatusCommand({
        id: params.id,
        status: body.status as MasterDataStatus.ACTIVE | MasterDataStatus.INACTIVE,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive an equipment item' })
  async archive(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<ArchiveEquipmentResult> {
    return this.commandBus.execute<ArchiveEquipmentCommand, ArchiveEquipmentResult>(
      new ArchiveEquipmentCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore an archived equipment item' })
  async restore(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<RestoreEquipmentResult> {
    return this.commandBus.execute<RestoreEquipmentCommand, RestoreEquipmentResult>(
      new RestoreEquipmentCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an unreferenced equipment item' })
  async delete(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteEquipmentResult> {
    return this.commandBus.execute<DeleteEquipmentCommand, DeleteEquipmentResult>(
      new DeleteEquipmentCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
