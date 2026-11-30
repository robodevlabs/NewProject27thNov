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
  SubmissionWithMemberCount,
} from '@/types/genealogy';
import type { ApprovalStatus, Database, SubmissionStatus } from '@/types/database';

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

export interface ListSubmissionsParams {
  status?: SubmissionStatus | 'all';
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function listSubmissions({
  status = 'all',
  search = '',
  page = 1,
  pageSize = 10,
}: ListSubmissionsParams = {}): Promise<{ data: SubmissionWithMemberCount[]; count: number }> {
  const supabase = getSupabaseClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('submissions')
    .select('*, submission_members(count)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status !== 'all') {
    query = query.eq('status', status);
  }
  if (search.trim()) {
    query = query.or(
      `submitter_name.ilike.%${search.trim()}%,submitter_email.ilike.%${search.trim()}%`
    );
  }

  const { data, error, count } = await query;
  if (error || !data) return { data: [], count: 0 };

  const enriched = (data as Array<Submission & { submission_members: Array<{ count: number }> }>).map(
    (row) => {
      const { submission_members, ...sub } = row;
      const memberCount = Array.isArray(submission_members)
        ? (submission_members[0] as { count: number } | undefined)?.count ?? 0
        : 0;
      return { ...sub, member_count: memberCount } as SubmissionWithMemberCount;
    }
  );

  return { data: enriched, count: count ?? 0 };
}

export interface SubmissionDetail extends Submission {
  members: SubmissionMember[];
  parent_person: PublicPerson | null;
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
    .order('generation_number', { ascending: true });

  let parent_person: PublicPerson | null = null;
  if (sub.target_parent_person_id) {
    const { data: pp } = await supabase
      .from('persons')
      .select('*')
      .eq('id', sub.target_parent_person_id)
      .single();
    parent_person = (pp as PublicPerson | null) ?? null;
  }

  return {
    ...(sub as Submission),
    members: (members ?? []) as SubmissionMember[],
    parent_person,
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
  const { data, error } = await getSupabaseClient().rpc('approve_submission', {
    p_submission_id: id,
    p_reviewer_notes: notes,
  });
  if (error) return { data: null, error: error.message };
  return { data: data as Record<string, unknown>, error: null };
}

export async function updateSubmissionMember(
  memberId: string,
  patch: Database['public']['Tables']['submission_members']['Update']
): Promise<{ data: SubmissionMember | null; error: string | null }> {
  const { data, error } = await getSupabaseClient()
    .from('submission_members')
    .update(patch)
    .eq('id', memberId)
    .select()
    .single();
  if (error) return { data: null, error: error.message };
  return { data: data as SubmissionMember, error: null };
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
  return { data: data as PublicPerson, error: null };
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
