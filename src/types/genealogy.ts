import type { Database } from './database';

export type PublicPerson = Database['public']['Tables']['persons']['Row'];
export type PersonPrivateDetails = Database['public']['Tables']['person_private_details']['Row'];
export type Submission = Database['public']['Tables']['submissions']['Row'];
export type SubmissionMember = Database['public']['Tables']['submission_members']['Row'];
export type AdminUser = Database['public']['Tables']['admin_users']['Row'];
export type AuditLog = Database['public']['Tables']['audit_logs']['Row'];

export interface PersonTreeNode {
  person: PublicPerson;
  children: PersonTreeNode[];
}

export interface AdminDashboardStats {
  approved_members_count: number;
  min_generation: number | null;
  max_generation: number | null;
  generations_count: number;
  pending_submissions_count: number;
  under_review_submissions_count: number;
  correction_requested_count: number;
  approved_submissions_count: number;
  rejected_submissions_count: number;
}

export interface AdminProfile {
  id: string;
  auth_user_id: string;
  role: 'reviewer' | 'editor' | 'super_admin';
  display_name: string;
  is_active: boolean;
  created_at: string;
}

export type SubmissionWithMemberCount = Submission & { member_count: number };

export interface SubmissionPersonSummary {
  id: string;
  full_name: string;
  full_name_ne: string | null;
  generation_number: number;
  branch_index: number | null;
  bansha_number: string | null;
}

export interface SubmissionListItem extends SubmissionWithMemberCount {
  parent_person: SubmissionPersonSummary | null;
}
