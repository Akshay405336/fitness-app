import { livenessResponseSchema, readinessResponseSchema } from '@fitness/contracts';
import { createZodDto } from 'nestjs-zod';

export class LivenessResponseDto extends createZodDto(livenessResponseSchema) {}

export class ReadinessResponseDto extends createZodDto(readinessResponseSchema) {}
