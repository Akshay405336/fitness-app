import { Controller, Get, HttpStatus, Inject, Param, Query, Req, Res } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type Request, type Response } from 'express';

import { ApiStandardErrorResponses } from '@/common/presentation/decorators/api-standard-responses.decorator';
import { SkipResponseEnvelope } from '@/common/presentation/decorators/skip-response-envelope.decorator';
import {
  MEDIA_CONTENT_PORT,
  type MediaContentPort,
} from '@/modules/workout/application/ports/media-content.port';
import { GetCatalogMediaQuery } from '@/modules/workout/application/queries/catalog/get-catalog-media/get-catalog-media.query';
import { type GetCatalogMediaResult } from '@/modules/workout/application/queries/catalog/get-catalog-media/get-catalog-media.result';
import { GetCatalogPackageQuery } from '@/modules/workout/application/queries/catalog/get-catalog-package/get-catalog-package.query';
import { type GetCatalogPackageResult } from '@/modules/workout/application/queries/catalog/get-catalog-package/get-catalog-package.result';
import { ListCatalogPackagesQuery } from '@/modules/workout/application/queries/catalog/list-catalog-packages/list-catalog-packages.query';
import { type ListCatalogPackagesResult } from '@/modules/workout/application/queries/catalog/list-catalog-packages/list-catalog-packages.result';
import {
  type PackageAccessType,
  type WorkoutDifficulty,
  type WorkoutGoal,
  type WorkoutLocation,
} from '@/modules/workout/domain/enums/workout.enums';
import { MediaIdParamsDto } from '@/modules/workout/presentation/dto/workout-media.dto';
import { ListCatalogPackagesQueryDto } from '@/modules/workout/presentation/dto/workout-package.dto';

import { parseHttpByteRange } from './admin-workout-media.controller';

@ApiTags('Workout Catalog')
@ApiStandardErrorResponses()
@Controller('workouts')
export class WorkoutCatalogController {
  constructor(
    private readonly queryBus: QueryBus,
    @Inject(MEDIA_CONTENT_PORT)
    private readonly mediaContent: MediaContentPort,
  ) {}

  @Get('packages')
  @ApiOperation({
    summary: 'List published workout packages for mobile discovery catalog',
  })
  async listPublishedPackages(
    @Query() query: ListCatalogPackagesQueryDto,
  ): Promise<ListCatalogPackagesResult> {
    return this.queryBus.execute<ListCatalogPackagesQuery, ListCatalogPackagesResult>(
      new ListCatalogPackagesQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        goal: query.goal as WorkoutGoal | undefined,
        difficulty: query.difficulty as WorkoutDifficulty | undefined,
        accessType: query.accessType as PackageAccessType | undefined,
        location: query.location as WorkoutLocation | undefined,
        categoryId: query.categoryId,
        isFeatured: query.isFeatured,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        // Mobile user authentication & subscriptions are intentionally out of scope in Phase 3;
        // entitlement defaults strictly to false so PREMIUM prescriptions remain locked.
        hasPremiumEntitlement: false,
      }),
    );
  }

  @Get('packages/:idOrSlug')
  @ApiOperation({
    summary:
      'Get a published workout package detail by ID or slug (hides PREMIUM workouts without entitlement)',
  })
  async getPublishedPackage(@Param('idOrSlug') idOrSlug: string): Promise<GetCatalogPackageResult> {
    return this.queryBus.execute<GetCatalogPackageQuery, GetCatalogPackageResult>(
      new GetCatalogPackageQuery(idOrSlug, false),
    );
  }

  @Get('media/:id/content')
  @SkipResponseEnvelope()
  @ApiOperation({
    summary: 'Stream published public/free catalog media assets with HTTP Range support',
  })
  async streamCatalogMedia(
    @Param() params: MediaIdParamsDto,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const entity = await this.queryBus.execute<GetCatalogMediaQuery, GetCatalogMediaResult>(
      new GetCatalogMediaQuery(params.id, false),
    );

    const parsedRange = parseHttpByteRange(req.headers.range, entity.props.fileSizeBytes);
    if (!parsedRange.ok) {
      res.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE);
      res.setHeader('Content-Range', `bytes */${entity.props.fileSizeBytes}`);
      res.end();
      return;
    }

    const result = await this.mediaContent.openStream({
      key: entity.props.storageKey,
      contentType: entity.props.mimeType,
      totalBytes: entity.props.fileSizeBytes,
      range: parsedRange.range,
    });

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=300');

    if (result.isPartial && result.startByte !== undefined && result.endByte !== undefined) {
      const chunkLength = result.endByte - result.startByte + 1;
      res.status(HttpStatus.PARTIAL_CONTENT);
      res.setHeader('Content-Length', chunkLength);
      res.setHeader(
        'Content-Range',
        `bytes ${result.startByte}-${result.endByte}/${result.totalBytes}`,
      );
    } else {
      res.status(HttpStatus.OK);
      res.setHeader('Content-Length', result.totalBytes);
    }

    result.stream.pipe(res);
  }
}
