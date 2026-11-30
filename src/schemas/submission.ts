import { z } from 'zod';
import { birthDatePrecisionSchema } from './person';

export const submissionMemberDraftSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(200),
  fullNameNe: z.string().trim().max(200).nullable().optional(),
  generationNumber: z.number().int().min(1).nullable().optional(),
  parentPersonId: z.uuid().nullable().optional(),
  birthDate: z.string().trim().nullable().optional(),
  birthDatePrecision: birthDatePrecisionSchema.default('unknown'),
  banshaNumber: z.string().trim().max(64).nullable().optional(),
  gender: z.string().trim().max(32).nullable().optional(),
  isLiving: z.boolean().nullable().optional(),
  biographySummary: z.string().trim().max(4000).nullable().optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
  pendingPhotoPath: z.string().trim().max(500).nullable().optional(),
  supportingDocumentPath: z.string().trim().max(500).nullable().optional(),
  contactEmail: z.email().nullable().optional(),
  contactPhone: z.string().trim().max(32).nullable().optional(),
});

export const submissionCreateSchema = z.object({
  submitterName: z.string().trim().min(2, 'Submitter name is required').max(150),
  submitterNameNe: z.string().trim().max(150).nullable().optional(),
  submitterEmail: z.email('Valid email address is required'),
  submitterPhone: z.string().trim().max(32).nullable().optional(),
  submitterAddress: z.string().trim().max(300).nullable().optional(),
  targetParentPersonId: z.uuid('Select a valid lineage ancestor').nullable(),
  selectedBranchIndex: z.number().int().min(1).nullable().optional(),
  selectedGen21PersonId: z.uuid().nullable().optional(),
  selectedGen22PersonId: z.uuid().nullable().optional(),
  members: z
    .array(submissionMemberDraftSchema)
    .min(1, 'At least one family member is required per submission'),
});

export type SubmissionCreateInput = z.infer<typeof submissionCreateSchema>;
