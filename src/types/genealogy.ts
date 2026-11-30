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
