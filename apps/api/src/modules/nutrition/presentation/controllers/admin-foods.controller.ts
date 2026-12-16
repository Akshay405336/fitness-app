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
import { CreateFoodCommand } from '@/modules/nutrition/application/commands/foods/create-food/create-food.command';
import { type CreateFoodResult } from '@/modules/nutrition/application/commands/foods/create-food/create-food.result';
import { DeleteFoodCommand } from '@/modules/nutrition/application/commands/foods/delete-food/delete-food.command';
import { type DeleteFoodResult } from '@/modules/nutrition/application/commands/foods/delete-food/delete-food.result';
import { UpdateFoodCommand } from '@/modules/nutrition/application/commands/foods/update-food/update-food.command';
import { type UpdateFoodResult } from '@/modules/nutrition/application/commands/foods/update-food/update-food.result';
import { GetFoodQuery } from '@/modules/nutrition/application/queries/foods/get-food/get-food.query';
import { type GetFoodResult } from '@/modules/nutrition/application/queries/foods/get-food/get-food.result';
import { ListFoodsQuery } from '@/modules/nutrition/application/queries/foods/list-foods/list-foods.query';
import { type ListFoodsResult } from '@/modules/nutrition/application/queries/foods/list-foods/list-foods.result';
import {
  CreateFoodRequestDto,
  FoodIdParamsDto,
  ListFoodsQueryDto,
  UpdateFoodRequestDto,
} from '@/modules/nutrition/presentation/dto/food.dto';
import { buildNutritionAuditActorContext } from '@/modules/nutrition/presentation/utils/actor-context.helper';

@ApiTags('Nutrition - Food Library')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/nutrition/foods')
export class AdminFoodsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List food items with dynamic nutrient values' })
  async list(@Query() query: ListFoodsQueryDto): Promise<ListFoodsResult> {
    return this.queryBus.execute<ListFoodsQuery, ListFoodsResult>(
      new ListFoodsQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get food item details with nutritional breakdown' })
  async getById(@Param() params: FoodIdParamsDto): Promise<GetFoodResult> {
    return this.queryBus.execute<GetFoodQuery, GetFoodResult>(new GetFoodQuery(params.id));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a food item with dynamic nutrient values' })
  async create(
    @Body() body: CreateFoodRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<CreateFoodResult> {
    return this.commandBus.execute<CreateFoodCommand, CreateFoodResult>(
      new CreateFoodCommand({
        name: body.name,
        baseQuantityGrams: body.baseQuantityGrams,
        description: body.description,
        nutrientValues: body.nutrientValues,
        actor: buildNutritionAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update food details and nutritional values' })
  async update(
    @Param() params: FoodIdParamsDto,
    @Body() body: UpdateFoodRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateFoodResult> {
    return this.commandBus.execute<UpdateFoodCommand, UpdateFoodResult>(
      new UpdateFoodCommand({
        id: params.id,
        name: body.name,
        baseQuantityGrams: body.baseQuantityGrams,
        description: body.description,
        nutrientValues: body.nutrientValues,
        actor: buildNutritionAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Replace food details and nutritional values' })
  async replace(
    @Param() params: FoodIdParamsDto,
    @Body() body: UpdateFoodRequestDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UpdateFoodResult> {
    return this.update(params, body, admin, req);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete food item without deleting referenced nutrients' })
  async remove(
    @Param() params: FoodIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteFoodResult> {
    return this.commandBus.execute<DeleteFoodCommand, DeleteFoodResult>(
      new DeleteFoodCommand({
        id: params.id,
        actor: buildNutritionAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
