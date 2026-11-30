import { getSupabaseClient } from '@/lib/supabase/client';
import { submissionCreateSchema, type SubmissionCreateInput } from '@/schemas/submission';
import type { Submission } from '@/types/genealogy';

/**
 * Service for descendant registration submissions and administrative review queries.
 */
export async function createSubmission(input: SubmissionCreateInput): Promise<Submission> {
  const parsed = submissionCreateSchema.parse(input);
  const supabase = getSupabaseClient();
  const submissionId = crypto.randomUUID();
  const now = new Date().toISOString();

  // Insert without .select() so anonymous submitters do not require SELECT access on submissions.
  const { error: submissionError } = await supabase.from('submissions').insert({
    id: submissionId,
    submitter_name: parsed.submitterName,
    submitter_email: parsed.submitterEmail,
    submitter_phone: parsed.submitterPhone ?? null,
    target_parent_person_id: parsed.targetParentPersonId,
    status: 'submitted',
  });

  if (submissionError) {
    throw new Error(`Failed to create submission: ${submissionError.message}`);
  }

  const memberRows = parsed.members.map((member) => ({
    submission_id: submissionId,
    parent_person_id: member.parentPersonId ?? parsed.targetParentPersonId,
    full_name: member.fullName,
    generation_number: member.generationNumber ?? null,
    birth_date: member.birthDate ?? null,
    birth_date_precision: member.birthDatePrecision,
    contact_email: member.contactEmail ?? null,
    contact_phone: member.contactPhone ?? null,
  }));

  const { error: membersError } = await supabase
    .from('submission_members')
    .insert(memberRows);

  if (membersError) {
    throw new Error(`Failed to attach submission members: ${membersError.message}`);
  }

  return {
    id: submissionId,
    submitter_name: parsed.submitterName,
    submitter_name_ne: null,
    submitter_email: parsed.submitterEmail,
    submitter_phone: parsed.submitterPhone ?? null,
    submitter_address: null,
    target_parent_person_id: parsed.targetParentPersonId,
    status: 'submitted',
    reviewer_notes: null,
    correction_message: null,
    rejection_reason: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: now,
    updated_at: now,
  };
}

/**
 * Lists submissions for administrative review. Protected by RLS for active admins.
 */
export async function listSubmissionsForReview(): Promise<Submission[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('submissions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to list submissions: ${error.message}`);
  }

  return data ?? [];
}
