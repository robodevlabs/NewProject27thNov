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

  const normalizedEmail = parsed.submitterEmail?.trim() || null;
  const normalizedPhone = parsed.submitterPhone.trim();

  // Insert without .select() so anonymous submitters do not require SELECT access on submissions.
  const { error: submissionError } = await supabase.from('submissions').insert({
    id: submissionId,
    submitter_name: parsed.submitterName,
    submitter_name_ne: parsed.submitterNameNe ?? null,
    submitter_email: normalizedEmail,
    submitter_phone: normalizedPhone,
    submitter_address: parsed.submitterAddress?.trim() || null,
    target_parent_person_id: parsed.targetParentPersonId,
    selected_branch_index: parsed.selectedBranchIndex ?? null,
    selected_gen21_person_id: parsed.selectedGen21PersonId ?? null,
    selected_gen22_person_id: parsed.selectedGen22PersonId ?? null,
    status: 'submitted',
  });

  if (submissionError) {
    throw new Error(`Failed to create submission: ${submissionError.message}`);
  }

  const memberIds = parsed.members.map(() => crypto.randomUUID());
  const memberRows = parsed.members.map((member, index) => ({
    id: memberIds[index],
    submission_id: submissionId,
    // Proposed parents are linked to the previous submission member. The
    // legacy parent_person_id column is only used for an approved anchor.
    parent_person_id: index === 0 ? member.parentPersonId ?? parsed.targetParentPersonId : null,
    parent_submission_member_id: index === 0 ? null : memberIds[index - 1],
    full_name: member.fullName,
    full_name_ne: member.fullNameNe ?? null,
    generation_number: member.generationNumber ?? null,
    birth_date: member.birthDate ?? null,
    birth_date_precision: member.birthDatePrecision,
    bansha_number: member.banshaNumber ?? null,
    gender: member.gender ?? null,
    is_living: member.isLiving ?? null,
    biography_summary: member.biographySummary ?? null,
    notes: member.notes ?? null,
    pending_photo_path: member.pendingPhotoPath ?? null,
    supporting_document_path: member.supportingDocumentPath ?? null,
    contact_email: member.contactEmail?.trim() || null,
    contact_phone: member.contactPhone?.trim() || null,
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
    submitter_name_ne: parsed.submitterNameNe ?? null,
    submitter_email: normalizedEmail,
    submitter_phone: normalizedPhone,
    submitter_address: parsed.submitterAddress?.trim() || null,
    target_parent_person_id: parsed.targetParentPersonId,
    selected_branch_index: parsed.selectedBranchIndex ?? null,
    selected_gen21_person_id: parsed.selectedGen21PersonId ?? null,
    selected_gen22_person_id: parsed.selectedGen22PersonId ?? null,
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
