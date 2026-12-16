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
import { ArchiveCategoryCommand } from '@/modules/workout/application/commands/categories/archive-category/archive-category.command';
import { type ArchiveCategoryResult } from '@/modules/workout/application/commands/categories/archive-category/archive-category.result';
import { ChangeCategoryStatusCommand } from '@/modules/workout/application/commands/categories/change-category-status/change-category-status.command';
import { type ChangeCategoryStatusResult } from '@/modules/workout/application/commands/categories/change-category-status/change-category-status.result';
import { CreateCategoryCommand } from '@/modules/workout/application/commands/categories/create-category/create-category.command';
import { type CreateCategoryResult } from '@/modules/workout/application/commands/categories/create-category/create-category.result';
import { DeleteCategoryCommand } from '@/modules/workout/application/commands/categories/delete-category/delete-category.command';
import { type DeleteCategoryResult } from '@/modules/workout/application/commands/categories/delete-category/delete-category.result';
import { RestoreCategoryCommand } from '@/modules/workout/application/commands/categories/restore-category/restore-category.command';
import { type RestoreCategoryResult } from '@/modules/workout/application/commands/categories/restore-category/restore-category.result';
import { UpdateCategoryCommand } from '@/modules/workout/application/commands/categories/update-category/update-category.command';
import { type UpdateCategoryResult } from '@/modules/workout/application/commands/categories/update-category/update-category.result';
import { GetCategoryQuery } from '@/modules/workout/application/queries/categories/get-category/get-category.query';
import { type GetCategoryResult } from '@/modules/workout/application/queries/categories/get-category/get-category.result';
import { ListCategoriesQuery } from '@/modules/workout/application/queries/categories/list-categories/list-categories.query';
import { type ListCategoriesResult } from '@/modules/workout/application/queries/categories/list-categories/list-categories.result';
import { type MasterDataStatus } from '@/modules/workout/domain/enums/workout.enums';
import {
  ChangeMasterStatusRequestDto,
  CreateWorkoutCategoryRequestDto,
  ListWorkoutCategoriesQueryDto,
  UpdateWorkoutCategoryRequestDto,
  WorkoutMasterIdParamsDto,
} from '@/modules/workout/presentation/dto/workout-master-data.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

@ApiTags('Workout Categories')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/categories')
export class AdminWorkoutCategoriesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List workout categories with pagination and filters' })
  async list(@Query() query: ListWorkoutCategoriesQueryDto): Promise<ListCategoriesResult> {
    return this.queryBus.execute<ListCategoriesQuery, ListCategoriesResult>(
      new ListCategoriesQuery({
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
  @ApiOperation({ summary: 'Get workout category details' })
  async getById(@Param() params: WorkoutMasterIdParamsDto): Promise<GetCategoryResult> {
    return this.queryBus.execute<GetCategoryQuery, GetCategoryResult>(
      new GetCategoryQuery(params.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a workout category' })
  async create(
    @Body() body: CreateWorkoutCategoryRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateCategoryResult> {
    return this.commandBus.execute<CreateCategoryCommand, CreateCategoryResult>(
      new CreateCategoryCommand({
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
  @ApiOperation({ summary: 'Update a workout category' })
  async update(
    @Param() params: WorkoutMasterIdParamsDto,
    @Body() body: UpdateWorkoutCategoryRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateCategoryResult> {
    return this.commandBus.execute<UpdateCategoryCommand, UpdateCategoryResult>(
      new UpdateCategoryCommand({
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
  @ApiOperation({ summary: 'Change workout category active/inactive status' })
  async changeStatus(
    @Param() params: WorkoutMasterIdParamsDto,
    @Body() body: ChangeMasterStatusRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<ChangeCategoryStatusResult> {
    return this.commandBus.execute<ChangeCategoryStatusCommand, ChangeCategoryStatusResult>(
      new ChangeCategoryStatusCommand({
        id: params.id,
        status: body.status as MasterDataStatus.ACTIVE | MasterDataStatus.INACTIVE,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive a workout category' })
  async archive(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<ArchiveCategoryResult> {
    return this.commandBus.execute<ArchiveCategoryCommand, ArchiveCategoryResult>(
      new ArchiveCategoryCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore an archived workout category' })
  async restore(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<RestoreCategoryResult> {
    return this.commandBus.execute<RestoreCategoryCommand, RestoreCategoryResult>(
      new RestoreCategoryCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an unreferenced workout category' })
  async delete(
    @Param() params: WorkoutMasterIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteCategoryResult> {
    return this.commandBus.execute<DeleteCategoryCommand, DeleteCategoryResult>(
      new DeleteCategoryCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
