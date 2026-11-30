export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'archived';
export type SubmissionStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
export type AdminRole = 'reviewer' | 'editor' | 'super_admin';
export type BirthDatePrecision = 'exact' | 'year' | 'approximate' | 'unknown';

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      persons: {
        Row: {
          id: string;
          bansha_number: string | null;
          generation_number: number;
          parent_id: string | null;
          full_name: string;
          full_name_ne: string | null;
          birth_date: string | null;
          birth_date_precision: BirthDatePrecision;
          death_date: string | null;
          is_living: boolean | null;
          photo_path: string | null;
          biography_summary: string | null;
          biography_summary_ne: string | null;
          branch_index: number | null;
          approval_status: ApprovalStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          bansha_number?: string | null;
          generation_number: number;
          parent_id?: string | null;
          full_name: string;
          full_name_ne?: string | null;
          birth_date?: string | null;
          birth_date_precision?: BirthDatePrecision;
          death_date?: string | null;
          is_living?: boolean | null;
          photo_path?: string | null;
          biography_summary?: string | null;
          biography_summary_ne?: string | null;
          branch_index?: number | null;
          approval_status?: ApprovalStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          bansha_number?: string | null;
          generation_number?: number;
          parent_id?: string | null;
          full_name?: string;
          full_name_ne?: string | null;
          birth_date?: string | null;
          birth_date_precision?: BirthDatePrecision;
          death_date?: string | null;
          is_living?: boolean | null;
          photo_path?: string | null;
          biography_summary?: string | null;
          biography_summary_ne?: string | null;
          branch_index?: number | null;
          approval_status?: ApprovalStatus;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'persons_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'persons';
            referencedColumns: ['id'];
          },
        ];
      };
      person_private_details: {
        Row: {
          person_id: string;
          email: string | null;
          phone: string | null;
          secondary_phone: string | null;
          current_location: string | null;
          permanent_address: string | null;
          notes: string | null;
          updated_at: string;
        };
        Insert: {
          person_id: string;
          email?: string | null;
          phone?: string | null;
          secondary_phone?: string | null;
          current_location?: string | null;
          permanent_address?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Update: {
          email?: string | null;
          phone?: string | null;
          secondary_phone?: string | null;
          current_location?: string | null;
          permanent_address?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'person_private_details_person_id_fkey';
            columns: ['person_id'];
            isOneToOne: true;
            referencedRelation: 'persons';
            referencedColumns: ['id'];
          },
        ];
      };
      submissions: {
        Row: {
          id: string;
          submitter_name: string;
          submitter_email: string;
          submitter_phone: string | null;
          target_parent_person_id: string | null;
          status: SubmissionStatus;
          reviewer_notes: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          submitter_name: string;
          submitter_email: string;
          submitter_phone?: string | null;
          target_parent_person_id?: string | null;
          status?: SubmissionStatus;
          reviewer_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          submitter_name?: string;
          submitter_email?: string;
          submitter_phone?: string | null;
          target_parent_person_id?: string | null;
          status?: SubmissionStatus;
          reviewer_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'submissions_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'admin_users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'submissions_target_parent_person_id_fkey';
            columns: ['target_parent_person_id'];
            isOneToOne: false;
            referencedRelation: 'persons';
            referencedColumns: ['id'];
          },
        ];
      };
      submission_members: {
        Row: {
          id: string;
          submission_id: string;
          parent_person_id: string | null;
          parent_submission_member_id: string | null;
          full_name: string;
          full_name_ne: string | null;
          generation_number: number | null;
          birth_date: string | null;
          birth_date_precision: BirthDatePrecision;
          pending_photo_path: string | null;
          supporting_document_path: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          parent_person_id?: string | null;
          parent_submission_member_id?: string | null;
          full_name: string;
          full_name_ne?: string | null;
          generation_number?: number | null;
          birth_date?: string | null;
          birth_date_precision?: BirthDatePrecision;
          pending_photo_path?: string | null;
          supporting_document_path?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string;
        };
        Update: {
          parent_person_id?: string | null;
          parent_submission_member_id?: string | null;
          full_name?: string;
          full_name_ne?: string | null;
          generation_number?: number | null;
          birth_date?: string | null;
          birth_date_precision?: BirthDatePrecision;
          pending_photo_path?: string | null;
          supporting_document_path?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'submission_members_parent_person_id_fkey';
            columns: ['parent_person_id'];
            isOneToOne: false;
            referencedRelation: 'persons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'submission_members_parent_submission_member_id_fkey';
            columns: ['parent_submission_member_id'];
            isOneToOne: false;
            referencedRelation: 'submission_members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'submission_members_submission_id_fkey';
            columns: ['submission_id'];
            isOneToOne: false;
            referencedRelation: 'submissions';
            referencedColumns: ['id'];
          },
        ];
      };
      admin_users: {
        Row: {
          id: string;
          auth_user_id: string;
          role: AdminRole;
          display_name: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          auth_user_id: string;
          role: AdminRole;
          display_name: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          role?: AdminRole;
          display_name?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_admin_id: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          changes: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_admin_id?: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          changes?: Record<string, unknown> | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'audit_logs_actor_admin_id_fkey';
            columns: ['actor_admin_id'];
            isOneToOne: false;
            referencedRelation: 'admin_users';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
