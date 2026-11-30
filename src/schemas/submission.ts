import { z } from 'zod';
import { birthDatePrecisionSchema } from './person';

export const submissionMemberDraftSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(200),
  generationNumber: z.number().int().min(1).nullable().optional(),
  parentPersonId: z.uuid().nullable().optional(),
  birthDate: z.string().trim().nullable().optional(),
  birthDatePrecision: birthDatePrecisionSchema.default('unknown'),
  contactEmail: z.email().nullable().optional(),
  contactPhone: z.string().trim().max(32).nullable().optional(),
});

export const submissionCreateSchema = z.object({
  submitterName: z.string().trim().min(2, 'Submitter name is required').max(150),
  submitterEmail: z.email('Valid email address is required'),
  submitterPhone: z.string().trim().max(32).nullable().optional(),
  targetParentPersonId: z.uuid('Select a valid lineage ancestor').nullable(),
  members: z
    .array(submissionMemberDraftSchema)
    .min(1, 'At least one family member is required per submission'),
});

export type SubmissionCreateInput = z.infer<typeof submissionCreateSchema>;
