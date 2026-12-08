import { z } from 'zod';

export const nonEmptyStringSchema = (label: string) =>
  z.string().trim().min(1, `${label} is required`);

export const positiveIntSchema = (label: string) =>
  z.coerce.number().int().positive(`${label} must be a positive integer`);
