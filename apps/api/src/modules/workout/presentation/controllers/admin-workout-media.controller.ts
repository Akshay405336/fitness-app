import { MAX_VIDEO_UPLOAD_BYTES } from '@fitness/contracts';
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
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type Request, type Response } from 'express';

import { type RequestContextPort } from '@/common/application/ports/request-context.port';
import { INJECTION_TOKENS } from '@/common/constants/injection-tokens';
import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';
import { ApiStandardErrorResponses } from '@/common/presentation/decorators/api-standard-responses.decorator';
import { SkipResponseEnvelope } from '@/common/presentation/decorators/skip-response-envelope.decorator';
import { AdminRole } from '@/modules/auth/domain/enums/admin-auth.enums';
import {
  CurrentAdmin,
  RequireAdminRoles,
} from '@/modules/auth/presentation/decorators/current-admin.decorator';
import { AdminAuthGuard } from '@/modules/auth/presentation/guards/admin-auth.guard';
import { type AuthenticatedAdmin } from '@/modules/auth/presentation/types/authenticated-admin.type';
import { DeleteMediaCommand } from '@/modules/workout/application/commands/media/delete-media/delete-media.command';
import { type DeleteMediaResult } from '@/modules/workout/application/commands/media/delete-media/delete-media.result';
import { UploadMediaCommand } from '@/modules/workout/application/commands/media/upload-media/upload-media.command';
import { type UploadMediaResult } from '@/modules/workout/application/commands/media/upload-media/upload-media.result';
import {
  MEDIA_CONTENT_PORT,
  type MediaByteRangeRequest,
  type MediaContentPort,
} from '@/modules/workout/application/ports/media-content.port';
import { GetMediaAssetQuery } from '@/modules/workout/application/queries/media/get-media-asset/get-media-asset.query';
import { type GetMediaAssetResult } from '@/modules/workout/application/queries/media/get-media-asset/get-media-asset.result';
import { ListMediaAssetsQuery } from '@/modules/workout/application/queries/media/list-media-assets/list-media-assets.query';
import { type ListMediaAssetsResult } from '@/modules/workout/application/queries/media/list-media-assets/list-media-assets.result';
import { toMediaAssetDto } from '@/modules/workout/application/services/workout-dto.mapper';
import {
  type MediaAssetKind,
  type MediaAssetPurpose,
} from '@/modules/workout/domain/enums/workout.enums';
import {
  ListMediaAssetsQueryDto,
  MediaIdParamsDto,
  UploadMediaBodyDto,
} from '@/modules/workout/presentation/dto/workout-media.dto';
import { buildAuditActorContext } from '@/modules/workout/presentation/utils/actor-context.helper';

interface UploadedMultipartFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export function parseHttpByteRange(
  rangeHeader: string | undefined,
  totalBytes: number,
): { ok: true; range?: MediaByteRangeRequest } | { ok: false } {
  if (!rangeHeader) return { ok: true };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match || totalBytes <= 0) return { ok: false };

  const startStr = match[1] ?? '';
  const endStr = match[2] ?? '';

  if (startStr === '' && endStr === '') return { ok: false };

  let start: number;
  let end: number;

  if (startStr === '') {
    const suffixLength = Number(endStr);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) return { ok: false };
    start = Math.max(0, totalBytes - suffixLength);
    end = totalBytes - 1;
  } else {
    start = Number(startStr);
    end = endStr === '' ? totalBytes - 1 : Math.min(Number(endStr), totalBytes - 1);
  }

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    start > end ||
    start >= totalBytes
  ) {
    return { ok: false };
  }

  return { ok: true, range: { start, end } };
}

@ApiTags('Workout Media')
@ApiBearerAuth('bearer')
@ApiStandardErrorResponses()
@UseGuards(AdminAuthGuard)
@RequireAdminRoles(AdminRole.SUPER_ADMIN)
@Controller('admin/workouts/media')
export class AdminWorkoutMediaController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Inject(MEDIA_CONTENT_PORT)
    private readonly mediaContent: MediaContentPort,
    @Optional()
    @Inject(INJECTION_TOKENS.REQUEST_CONTEXT)
    private readonly requestContext?: RequestContextPort,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List uploaded workout media assets' })
  async list(@Query() query: ListMediaAssetsQueryDto): Promise<ListMediaAssetsResult> {
    return this.queryBus.execute<ListMediaAssetsQuery, ListMediaAssetsResult>(
      new ListMediaAssetsQuery({
        page: query.page,
        limit: query.limit,
        search: query.search,
        mediaKind: query.mediaKind as MediaAssetKind | undefined,
        purpose: query.purpose as MediaAssetPurpose | undefined,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workout media metadata' })
  async getById(@Param() params: MediaIdParamsDto) {
    const entity = await this.queryBus.execute<GetMediaAssetQuery, GetMediaAssetResult>(
      new GetMediaAssetQuery(params.id),
    );
    return toMediaAssetDto(entity);
  }

  @Get(':id/content')
  @SkipResponseEnvelope()
  @ApiOperation({ summary: 'Stream workout media binary content with HTTP Range support' })
  async streamContent(
    @Param() params: MediaIdParamsDto,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const entity = await this.queryBus.execute<GetMediaAssetQuery, GetMediaAssetResult>(
      new GetMediaAssetQuery(params.id),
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
    res.setHeader('Cache-Control', 'private, max-age=300');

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

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: MAX_VIDEO_UPLOAD_BYTES,
        files: 1,
      },
    }),
  )
  @ApiOperation({ summary: 'Upload an image or video asset for exercises or workout packages' })
  async upload(
    @UploadedFile() file: UploadedMultipartFile | undefined,
    @Body() body: UploadMediaBodyDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<UploadMediaResult> {
    if (!file || !Buffer.isBuffer(file.buffer)) {
      throw new DomainValidationException('A media file is required.', [
        { field: 'file', message: 'File upload is required.' },
      ]);
    }

    return this.commandBus.execute<UploadMediaCommand, UploadMediaResult>(
      new UploadMediaCommand({
        buffer: file.buffer,
        declaredMimeType: file.mimetype,
        originalFileName: file.originalname,
        purpose: body.purpose as MediaAssetPurpose,
        width: body.width,
        height: body.height,
        durationSeconds: body.durationSeconds,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an unreferenced workout media asset' })
  async delete(
    @Param() params: MediaIdParamsDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
    @Req() req: Request,
  ): Promise<DeleteMediaResult> {
    return this.commandBus.execute<DeleteMediaCommand, DeleteMediaResult>(
      new DeleteMediaCommand({
        id: params.id,
        actor: buildAuditActorContext(admin, req, this.requestContext),
      }),
    );
  }
}
