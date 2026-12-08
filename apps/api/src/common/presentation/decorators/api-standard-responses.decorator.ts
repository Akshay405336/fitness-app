import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { ApiErrorResponseDto } from '@/common/presentation/responses/api-response.dto';

export function ApiStandardErrorResponses() {
  return applyDecorators(
    ApiResponse({ status: 400, description: 'Validation error', type: ApiErrorResponseDto }),
    ApiResponse({ status: 429, description: 'Rate limit exceeded', type: ApiErrorResponseDto }),
    ApiResponse({ status: 500, description: 'Internal server error', type: ApiErrorResponseDto }),
  );
}
