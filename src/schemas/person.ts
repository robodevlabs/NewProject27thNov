import { z } from 'zod';

export const birthDatePrecisionSchema = z.enum([
  'exact',
  'year',
  'approximate',
  'unknown',
]);

export const personCreateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(200),
  generationNumber: z.number().int().min(1, 'Generation number must be positive'),
  parentId: z.uuid('Parent ID must be a valid UUID').nullable(),
  banshaNumber: z.string().trim().max(64).nullable().optional(),
  birthDate: z.string().trim().nullable().optional(),
  birthDatePrecision: birthDatePrecisionSchema.default('unknown'),
  isLiving: z.boolean().nullable().optional(),
  biographySummary: z.string().trim().max(4000).nullable().optional(),
});

export type PersonCreateInput = z.infer<typeof personCreateSchema>;
