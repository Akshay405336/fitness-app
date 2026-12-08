import { z } from 'zod';

export const validationErrorDetailSchema = z.object({
  field: z.string(),
  message: z.string(),
  code: z.string().optional(),
});

export type ValidationErrorDetail = z.infer<typeof validationErrorDetailSchema>;

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.array(validationErrorDetailSchema).optional(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

export const apiErrorResponseSchema = z.object({
  success: z.literal(false),
  error: apiErrorSchema,
  requestId: z.string(),
  timestamp: z.string(),
});

export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export const apiResponseSchema = <TData extends z.ZodTypeAny>(dataSchema: TData) =>
  z.object({
    success: z.literal(true),
    message: z.string().optional(),
    data: dataSchema,
    requestId: z.string(),
    timestamp: z.string(),
  });

export interface ApiResponse<TData> {
  success: true;
  message?: string;
  data: TData;
  requestId: string;
  timestamp: string;
}
