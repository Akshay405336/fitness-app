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
import { CreateNutrientCommand } from '@/modules/nutrition/application/commands/nutrients/create-nutrient/create-nutrient.command';
import { type CreateNutrientResult } from '@/modules/nutrition/application/commands/nutrients/create-nutrient/create-nutrient.result';
import { DeleteNutrientCommand } from '@/modules/nutrition/application/commands/nutrients/delete-nutrient/delete-nutrient.command';
import { type DeleteNutrientResult } from '@/modules/nutrition/application/commands/nutrients/delete-nutrient/delete-nutrient.result';
import { UpdateNutrientCommand } from '@/modules/nutrition/application/commands/nutrients/update-nutrient/update-nutrient.command';
import { type UpdateNutrientResult } from '@/modules/nutrition/application/commands/nutrients/update-nutrient/update-nutrient.result';
import { GetNutrientQuery } from '@/modules/nutrition/application/queries/nutrients/get-nutrient/get-nutrient.query';
import { type GetNutrientResult } from '@/modules/nutrition/application/queries/nutrients/get-nutrient/get-nutrient.result';
import { ListNutrientsQuery } from '@/modules/nutrition/application/queries/nutrients/list-nutrients/list-nutrients.query';
import { type ListNutrientsResult } from '@/modules/nutrition/application/queries/nutrients/list-nutrients/list-nutrients.result';
import { type NutrientUnit } from '@/modules/nutrition/domain/enums/nutrition.enums';
import {
  CreateNutrientRequestDto,
  ListNutrientsQueryDto,
  NutrientIdParamsDto,
  UpdateNutrientRequestDto,
} from '@/modules/nutrition/presentation/dto/nutrient.dto';
import { buildNutritionAuditActorContext } from '@/modules/nutrition/presentation/utils/actor-context.helper';

@ApiTags('Nutrition - Nutrients')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/nutrition/nutrients')
export class AdminNutrientsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List nutrients with search and pagination' })
  async list(@Query() query: ListNutrientsQueryDto): Promise<ListNutrientsResult> {
    return this.queryBus.execute<ListNutrientsQuery, ListNutrientsResult>(
      new ListNutrientsQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get nutrient details' })
  async getById(@Param() params: NutrientIdParamsDto): Promise<GetNutrientResult> {
    return this.queryBus.execute<GetNutrientQuery, GetNutrientResult>(
      new GetNutrientQuery(params.id),
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a reusable nutrient' })
  async create(
    @Body() body: CreateNutrientRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateNutrientResult> {
    return this.commandBus.execute<CreateNutrientCommand, CreateNutrientResult>(
      new CreateNutrientCommand({
        name: body.name,
        unit: body.unit as NutrientUnit,
        description: body.description,
        actor: buildNutritionAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update nutrient details' })
  async update(
    @Param() params: NutrientIdParamsDto,
    @Body() body: UpdateNutrientRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateNutrientResult> {
    return this.commandBus.execute<UpdateNutrientCommand, UpdateNutrientResult>(
      new UpdateNutrientCommand({
        id: params.id,
        name: body.name,
        unit: body.unit as NutrientUnit | undefined,
        description: body.description,
        actor: buildNutritionAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Replace nutrient details' })
  async replace(
    @Param() params: NutrientIdParamsDto,
    @Body() body: UpdateNutrientRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateNutrientResult> {
    return this.update(params, body, admin, req);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an unreferenced nutrient' })
  async remove(
    @Param() params: NutrientIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteNutrientResult> {
    return this.commandBus.execute<DeleteNutrientCommand, DeleteNutrientResult>(
      new DeleteNutrientCommand({
        id: params.id,
        actor: buildNutritionAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
