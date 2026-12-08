import { paginationQuerySchema } from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class PaginationQueryDto extends createZodDto(paginationQuerySchema) {}
