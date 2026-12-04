/**
 * admin.service.ts
 * All Supabase queries used exclusively by the admin dashboard.
 * Never call this from public-facing pages.
 */
import type { Session, AuthChangeEvent } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/lib/supabase/client';
import type {
  AdminProfile,
  AdminDashboardStats,
  PublicPerson,
  PersonPrivateDetails,
  Submission,
  SubmissionMember,
  AuditLog,
  SubmissionListItem,
  SubmissionPersonSummary,
} from '@/types/genealogy';
import type { ApprovalStatus, Database, SubmissionStatus } from '@/types/database';
import {
  createPrivateAssetSignedUrl,
  getPublicPhotoUrl,
  promotePendingPhotoToPublic,
  removeAsset,
  uploadAsset,
} from '@/services/storage.service';
import { invalidateApprovedPersons } from '@/services/persons.service';

// ─── Auth ────────────────────────────────────────────────────────────────────

export async function getSession(): Promise<Session | null> {
  const { data } = await getSupabaseClient().auth.getSession();
  return data.session;
}

export async function signIn(
  email: string,
  password: string
): Promise<{ session: Session | null; error: string | null }> {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email,
    password,
  });
  if (error) return { session: null, error: error.message };
  return { session: data.session, error: null };
}

export async function signOut(): Promise<void> {
  await getSupabaseClient().auth.signOut();
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
) {
  return getSupabaseClient().auth.onAuthStateChange(callback);
}

// ─── Admin profile ────────────────────────────────────────────────────────────

export async function getCurrentAdminProfile(): Promise<AdminProfile | null> {
  const { data, error } = await getSupabaseClient().rpc('get_current_admin_profile');
  if (error || !data || (data as AdminProfile[]).length === 0) return null;
  return (data as AdminProfile[])[0] ?? null;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<AdminDashboardStats | null> {
  const { data, error } = await getSupabaseClient().rpc('get_admin_dashboard_stats');
  if (error || !data) return null;
  return data as unknown as AdminDashboardStats;
}

export async function getRecentSubmissions(limit = 5): Promise<Submission[]> {
  const { data, error } = await getSupabaseClient()
    .from('submissions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data as Submission[];
}

export async function getRecentAuditLogs(limit = 10): Promise<AuditLog[]> {
  const { data, error } = await getSupabaseClient()
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data as AuditLog[];
}

// ─── Submissions ──────────────────────────────────────────────────────────────

export type SubmissionListFilter = SubmissionStatus | 'all' | 'pending_review';

export interface ListSubmissionsParams {
  status?: SubmissionListFilter;
  search?: string;
  page?: number;
  pageSize?: number;
}

const PERSON_SUMMARY_COLUMNS = 'id, full_name, full_name_ne, generation_number, branch_index, bansha_number';

export async function listSubmissions({
  status = 'all',
  search = '',
  page = 1,
  pageSize = 10,
}: ListSubmissionsParams = {}): Promise<{ data: SubmissionListItem[]; count: number }> {
  const supabase = getSupabaseClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('submissions')
    .select('*, submission_members(count)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status === 'pending_review' || status === 'submitted') {
    query = query.in('status', ['submitted', 'correction_requested']);
  } else if (status !== 'all') {
    query = query.eq('status', status);
  }

  if (search.trim()) {
    const term = search.trim();
    query = query.or(
      `submitter_name.ilike.%${term}%,submitter_email.ilike.%${term}%,submitter_phone.ilike.%${term}%`
    );
  }

  const { data, error, count } = await query;
  if (error || !data) return { data: [], count: 0 };

  const parentIds = Array.from(
    new Set(
      data
        .map((row) => row.target_parent_person_id)
        .filter((value): value is string => Boolean(value))
    )
  );

  const parentMap = new Map<string, SubmissionPersonSummary>();
  if (parentIds.length > 0) {
    const { data: parents } = await supabase
      .from('persons')
      .select(PERSON_SUMMARY_COLUMNS)
      .in('id', parentIds);

    for (const parent of parents ?? []) {
      parentMap.set(parent.id, parent as SubmissionPersonSummary);
    }
  }

  const enriched = (
    data as Array<Submission & { submission_members: Array<{ count: number }> }>
  ).map((row) => {
    const { submission_members, ...sub } = row;
    const memberCount = Array.isArray(submission_members)
      ? (submission_members[0] as { count: number } | undefined)?.count ?? 0
      : 0;
    return {
      ...sub,
      member_count: memberCount,
      parent_person: sub.target_parent_person_id
        ? parentMap.get(sub.target_parent_person_id) ?? null
        : null,
    } as SubmissionListItem;
  });

  return { data: enriched, count: count ?? 0 };
}

export interface SubmissionDetail extends Submission {
  members: SubmissionMember[];
  parent_person: PublicPerson | null;
  ancestors: PublicPerson[];
  selected_gen21_person: PublicPerson | null;
  selected_gen22_person: PublicPerson | null;
  approved_persons_exist: boolean;
}

export async function getSubmissionById(id: string): Promise<SubmissionDetail | null> {
  const supabase = getSupabaseClient();

  const { data: sub, error: subError } = await supabase
    .from('submissions')
    .select('*')
    .eq('id', id)
    .single();

  if (subError || !sub) return null;

  const { data: members } = await supabase
    .from('submission_members')
    .select('*')
    .eq('submission_id', id)
    .order('generation_number', { ascending: true })
    .order('created_at', { ascending: true });

  let parent_person: PublicPerson | null = null;
  if (sub.target_parent_person_id) {
    const { data: pp } = await supabase
      .from('persons')
      .select('*')
      .eq('id', sub.target_parent_person_id)
      .maybeSingle();
    parent_person = (pp as PublicPerson | null) ?? null;
  }

  const ancestors: PublicPerson[] = [];
  let ancestorCursor = parent_person;
  const visited = new Set<string>();
  while (ancestorCursor && !visited.has(ancestorCursor.id) && ancestors.length < 50) {
    visited.add(ancestorCursor.id);
    ancestors.unshift(ancestorCursor);
    if (!ancestorCursor.parent_id) break;

    const { data: nextAncestor } = await supabase
      .from('persons')
      .select('*')
      .eq('id', ancestorCursor.parent_id)
      .maybeSingle();

    ancestorCursor = (nextAncestor as PublicPerson | null) ?? null;
  }

  const requestedAncestorIds = [sub.selected_gen21_person_id, sub.selected_gen22_person_id].filter(
    (value): value is string => Boolean(value)
  );

  const selectedPersons = new Map<string, PublicPerson>();
  if (requestedAncestorIds.length > 0) {
    const { data: selected } = await supabase
      .from('persons')
      .select('*')
      .in('id', requestedAncestorIds);

    for (const person of selected ?? []) {
      selectedPersons.set(person.id, person as PublicPerson);
    }
  }

  const { count: approvedCount } = await supabase
    .from('persons')
    .select('id', { count: 'exact', head: true })
    .eq('approval_status', 'approved');

  return {
    ...(sub as Submission),
    members: (members ?? []) as SubmissionMember[],
    parent_person,
    ancestors,
    selected_gen21_person: sub.selected_gen21_person_id
      ? selectedPersons.get(sub.selected_gen21_person_id) ?? null
      : null,
    selected_gen22_person: sub.selected_gen22_person_id
      ? selectedPersons.get(sub.selected_gen22_person_id) ?? null
      : null,
    approved_persons_exist: (approvedCount ?? 0) > 0,
  };
}

export async function transitionSubmissionStatus(
  id: string,
  newStatus: SubmissionStatus,
  reason?: string
): Promise<{ data: Submission | null; error: string | null }> {
  const { data, error } = await getSupabaseClient().rpc('transition_submission_status', {
    p_submission_id: id,
    p_new_status: newStatus,
    p_reason: reason,
  });
  if (error) return { data: null, error: error.message };
  return { data: data as Submission, error: null };
}

export async function approveSubmission(
  id: string,
  notes?: string
): Promise<{ data: Record<string, unknown> | null; error: string | null }> {
  const supabase = getSupabaseClient();
  const { data: pendingMembers } = await supabase
    .from('submission_members')
    .select('pending_photo_path')
    .eq('submission_id', id)
    .not('pending_photo_path', 'is', null);

  const { data, error } = await supabase.rpc('approve_submission', {
    p_submission_id: id,
    p_reviewer_notes: notes,
  });
  if (error) return { data: null, error: error.message };

  const pendingPaths = (pendingMembers ?? [])
    .map((m) => m.pending_photo_path)
    .filter((p): p is string => Boolean(p && p.trim()));

  if (pendingPaths.length > 0) {
    await Promise.allSettled(
      pendingPaths.map((path) => promotePendingPhotoToPublic(path))
    );
  }

  invalidateApprovedPersons();
  return { data: data as Record<string, unknown>, error: null };
}

export async function updateSubmissionAdmin(
  submissionId: string,
  submissionPatch: Database['public']['Tables']['submissions']['Update'],
  memberPatches: Array<Record<string, unknown>> = []
): Promise<{ data: Submission | null; error: string | null }> {
  const { data, error } = await getSupabaseClient().rpc('update_submission_admin', {
    p_submission_id: submissionId,
    p_submission_patch: submissionPatch,
    p_member_patches: memberPatches,
  });
  if (error) return { data: null, error: error.message };
  return { data: data as Submission, error: null };
}

export async function updateSubmissionMemberAdmin(
  submissionId: string,
  memberId: string,
  patch: Database['public']['Tables']['submission_members']['Update']
): Promise<{ data: Submission | null; error: string | null }> {
  return updateSubmissionAdmin(submissionId, {}, [{ id: memberId, ...patch }]);
}

export async function saveSubmissionVerificationNote(
  submissionId: string,
  note: string
): Promise<{ data: Submission | null; error: string | null }> {
  return updateSubmissionAdmin(submissionId, { reviewer_notes: note });
}

export async function uploadSubmissionMemberPhoto(
  submissionId: string,
  memberId: string,
  file: File
): Promise<{ path: string | null; error: string | null }> {
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExtension = /^[a-z0-9]+$/.test(extension) ? extension : 'jpg';
  const objectPath = `${submissionId}/${memberId}-${Date.now()}.${safeExtension}`;

  try {
    const asset = await uploadAsset('pendingPhotos', objectPath, file);
    return { path: asset.path, error: null };
  } catch (error) {
    return {
      path: null,
      error: error instanceof Error ? error.message : 'Failed to upload photograph.',
    };
  }
}

export async function getSubmissionPhotoUrl(path: string): Promise<string | null> {
  try {
    return await createPrivateAssetSignedUrl('pendingPhotos', path, 600);
  } catch {
    return null;
  }
}

export function getApprovedPhotoUrl(path: string): string {
  return getPublicPhotoUrl(path);
}

// ─── Members ──────────────────────────────────────────────────────────────────

export interface ListPersonsParams {
  search?: string;
  generation?: number | 'all';
  status?: ApprovalStatus | 'all';
  page?: number;
  pageSize?: number;
}

export async function listPersons({
  search = '',
  generation = 'all',
  status = 'approved',
  page = 1,
  pageSize = 20,
}: ListPersonsParams = {}): Promise<{ data: PublicPerson[]; count: number }> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = getSupabaseClient()
    .from('persons')
    .select('*', { count: 'exact' })
    .order('generation_number', { ascending: true })
    .order('sibling_order', { ascending: true, nullsFirst: false })
    .order('full_name', { ascending: true })
    .range(from, to);

  if (status !== 'all') {
    query = query.eq('approval_status', status);
  }
  if (generation !== 'all') {
    query = query.eq('generation_number', generation);
  }
  if (search.trim()) {
    query = query.or(
      `full_name.ilike.%${search.trim()}%,full_name_ne.ilike.%${search.trim()}%,bansha_number.ilike.%${search.trim()}%`
    );
  }

  const { data, error, count } = await query;
  if (error || !data) return { data: [], count: 0 };
  return { data: data as PublicPerson[], count: count ?? 0 };
}

export interface PersonDetail extends PublicPerson {
  private_details: PersonPrivateDetails | null;
  children: PublicPerson[];
}

export async function getPersonById(id: string): Promise<PersonDetail | null> {
  const supabase = getSupabaseClient();

  const { data: person, error } = await supabase
    .from('persons')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !person) return null;

  const { data: privateDetails } = await supabase
    .from('person_private_details')
    .select('*')
    .eq('person_id', id)
    .single();

  const { data: children } = await supabase
    .from('persons')
    .select('*')
    .eq('parent_id', id)
    .order('sibling_order', { ascending: true, nullsFirst: false })
    .order('full_name', { ascending: true });

  return {
    ...(person as PublicPerson),
    private_details: (privateDetails as PersonPrivateDetails | null) ?? null,
    children: (children ?? []) as PublicPerson[],
  };
}

export async function updatePersonAdmin(
  personId: string,
  personPatch: Record<string, unknown>,
  privatePatch?: Record<string, unknown>
): Promise<{ data: PublicPerson | null; error: string | null }> {
  const { data, error } = await getSupabaseClient().rpc('update_person_admin', {
    p_person_id: personId,
    p_person_patch: personPatch,
    p_private_patch: privatePatch,
  });
  if (error) return { data: null, error: error.message };
  invalidateApprovedPersons();
  return { data: data as PublicPerson, error: null };
}

export async function archivePersonAdmin(
  personId: string,
  reason?: string
): Promise<{ data: PublicPerson | null; error: string | null }> {
  const { data, error } = await getSupabaseClient().rpc('archive_person_admin', {
    p_person_id: personId,
    p_reason: reason,
  });
  if (error) return { data: null, error: error.message };
  invalidateApprovedPersons();
  return { data: data as PublicPerson, error: null };
}

export async function createPersonAdmin(
  personData: Record<string, unknown>,
  privateData?: Record<string, unknown>
): Promise<{ data: PublicPerson | null; error: string | null }> {
  const { data, error } = await getSupabaseClient().rpc('create_person_admin', {
    p_person_data: personData,
    p_private_data: privateData,
  });
  if (error) return { data: null, error: error.message };
  invalidateApprovedPersons();
  return { data: data as PublicPerson, error: null };
}

export async function uploadApprovedMemberPhoto(
  file: File
): Promise<{ path: string | null; error: string | null }> {
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExtension = /^[a-z0-9]+$/.test(extension) ? extension : 'jpg';
  const objectPath = `approved/${crypto.randomUUID()}.${safeExtension}`;

  try {
    const asset = await uploadAsset('publicPhotos', objectPath, file);
    return { path: asset.path, error: null };
  } catch (error) {
    return {
      path: null,
      error: error instanceof Error ? error.message : 'Failed to upload photograph.',
    };
  }
}

export async function removeApprovedMemberPhoto(
  objectPath: string
): Promise<{ error: string | null }> {
  if (!objectPath || objectPath.startsWith('/') || objectPath.startsWith('http')) {
    return { error: null };
  }
  try {
    await removeAsset('publicPhotos', objectPath);
    return { error: null };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Failed to remove photograph.',
    };
  }
}

export async function reorderSiblingsAdmin(
  parentId: string,
  orderedChildIds: string[]
): Promise<{ data: PublicPerson[] | null; error: string | null }> {
  const { data, error } = await getSupabaseClient().rpc('reorder_siblings_admin', {
    p_parent_id: parentId,
    p_ordered_child_ids: orderedChildIds,
  });
  if (error) return { data: null, error: error.message };
  invalidateApprovedPersons();
  return { data: (data ?? []) as PublicPerson[], error: null };
}

// ─── Activity log ─────────────────────────────────────────────────────────────

export interface ListAuditLogsParams {
  action?: string;
  page?: number;
  pageSize?: number;
}

export async function listAuditLogs({
  action = '',
  page = 1,
  pageSize = 20,
}: ListAuditLogsParams = {}): Promise<{ data: AuditLog[]; count: number }> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = getSupabaseClient()
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (action.trim()) {
    query = query.eq('action', action.trim());
  }

  const { data, error, count } = await query;
  if (error || !data) return { data: [], count: 0 };
  return { data: data as AuditLog[], count: count ?? 0 };
}
