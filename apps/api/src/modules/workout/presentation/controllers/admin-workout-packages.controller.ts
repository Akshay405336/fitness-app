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
import { CreatePackageCommand } from '@/modules/workout/application/commands/packages/create-package/create-package.command';
import { type CreatePackageResult } from '@/modules/workout/application/commands/packages/create-package/create-package.result';
import { DeletePackageCommand } from '@/modules/workout/application/commands/packages/delete-package/delete-package.command';
import { type DeletePackageResult } from '@/modules/workout/application/commands/packages/delete-package/delete-package.result';
import { UpdatePackageCommand } from '@/modules/workout/application/commands/packages/update-package/update-package.command';
import { type UpdatePackageResult } from '@/modules/workout/application/commands/packages/update-package/update-package.result';
import { GetPackageQuery } from '@/modules/workout/application/queries/packages/get-package/get-package.query';
import { type GetPackageResult } from '@/modules/workout/application/queries/packages/get-package/get-package.result';
import { ListPackagesQuery } from '@/modules/workout/application/queries/packages/list-packages/list-packages.query';
import { type ListPackagesResult } from '@/modules/workout/application/queries/packages/list-packages/list-packages.result';
import {
  CreateWorkoutPackageRequestDto,
  ListWorkoutPackagesQueryDto,
  UpdateWorkoutPackageRequestDto,
  WorkoutPackageIdParamsDto,
} from '@/modules/workout/presentation/dto/workout-package.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

@ApiTags('Workout Packages')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/packages')
export class AdminWorkoutPackagesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List workout packages with search and computed totals' })
  async list(@Query() query: ListWorkoutPackagesQueryDto): Promise<ListPackagesResult> {
    return this.queryBus.execute<ListPackagesQuery, ListPackagesResult>(
      new ListPackagesQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':packageId')
  @ApiOperation({
    summary: 'Get complete workout package hierarchy (weeks -> days -> exercise occurrences)',
  })
  async getById(@Param() params: WorkoutPackageIdParamsDto): Promise<GetPackageResult> {
    return this.queryBus.execute<GetPackageQuery, GetPackageResult>(
      new GetPackageQuery(params.packageId),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a workout package referencing ordered workout weeks' })
  async create(
    @Body() body: CreateWorkoutPackageRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreatePackageResult> {
    return this.commandBus.execute<CreatePackageCommand, CreatePackageResult>(
      new CreatePackageCommand({
        name: body.name,
        description: body.description,
        coverMediaId: body.coverMediaId,
        weekIds: body.weekIds,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':packageId')
  @ApiOperation({ summary: 'Update workout package metadata and ordered workout weeks' })
  async update(
    @Param() params: WorkoutPackageIdParamsDto,
    @Body() body: UpdateWorkoutPackageRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdatePackageResult> {
    return this.commandBus.execute<UpdatePackageCommand, UpdatePackageResult>(
      new UpdatePackageCommand({
        packageId: params.packageId,
        name: body.name,
        description: body.description,
        coverMediaId: body.coverMediaId,
        weekIds: body.weekIds,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Put(':packageId')
  @ApiOperation({ summary: 'Replace workout package metadata and ordered workout weeks' })
  async replace(
    @Param() params: WorkoutPackageIdParamsDto,
    @Body() body: UpdateWorkoutPackageRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdatePackageResult> {
    return this.update(params, body, admin, req);
  }

  @Delete(':packageId')
  @ApiOperation({
    summary: 'Delete workout package without removing referenced weeks, days, or exercises',
  })
  async remove(
    @Param() params: WorkoutPackageIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeletePackageResult> {
    return this.commandBus.execute<DeletePackageCommand, DeletePackageResult>(
      new DeletePackageCommand({
        packageId: params.packageId,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
