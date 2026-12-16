import {
  listMediaAssetsQuerySchema,
  mediaIdParamsSchema,
  uploadMediaBodySchema,
} from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class MediaIdParamsDto extends createZodDto(mediaIdParamsSchema) {}

export class UploadMediaBodyDto extends createZodDto(uploadMediaBodySchema) {}

export class ListMediaAssetsQueryDto extends createZodDto(listMediaAssetsQuerySchema) {}
