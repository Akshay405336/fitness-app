import { apiErrorResponseSchema, paginationMetaSchema } from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class ApiErrorResponseDto extends createZodDto(apiErrorResponseSchema) {}

export class PaginationMetaDto extends createZodDto(paginationMetaSchema) {}
