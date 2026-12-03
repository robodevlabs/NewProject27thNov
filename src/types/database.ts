export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'archived';
export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'correction_requested'
  | 'approved'
  | 'rejected';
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
          sibling_order: number | null;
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
          gender: string | null;
          occupation: string | null;
          approval_status: ApprovalStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          bansha_number?: string | null;
          generation_number: number;
          parent_id?: string | null;
          sibling_order?: number | null;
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
          gender?: string | null;
          occupation?: string | null;
          approval_status?: ApprovalStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          bansha_number?: string | null;
          generation_number?: number;
          parent_id?: string | null;
          sibling_order?: number | null;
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
          gender?: string | null;
          occupation?: string | null;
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
          submitter_name_ne: string | null;
          submitter_email: string | null;
          submitter_phone: string | null;
          submitter_address: string | null;
          target_parent_person_id: string | null;
          selected_branch_index: number | null;
          selected_gen21_person_id: string | null;
          selected_gen22_person_id: string | null;
          status: SubmissionStatus;
          reviewer_notes: string | null;
          correction_message: string | null;
          rejection_reason: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          submitter_name: string;
          submitter_name_ne?: string | null;
          submitter_email?: string | null;
          submitter_phone?: string | null;
          submitter_address?: string | null;
          target_parent_person_id?: string | null;
          selected_branch_index?: number | null;
          selected_gen21_person_id?: string | null;
          selected_gen22_person_id?: string | null;
          status?: SubmissionStatus;
          reviewer_notes?: string | null;
          correction_message?: string | null;
          rejection_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          submitter_name?: string;
          submitter_name_ne?: string | null;
          submitter_email?: string | null;
          submitter_phone?: string | null;
          submitter_address?: string | null;
          target_parent_person_id?: string | null;
          selected_branch_index?: number | null;
          selected_gen21_person_id?: string | null;
          selected_gen22_person_id?: string | null;
          status?: SubmissionStatus;
          reviewer_notes?: string | null;
          correction_message?: string | null;
          rejection_reason?: string | null;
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
          person_id: string | null;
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
          bansha_number: string | null;
          gender: string | null;
          is_living: boolean | null;
          biography_summary: string | null;
          notes: string | null;
          updated_at: string;
          updated_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          person_id?: string | null;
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
          bansha_number?: string | null;
          gender?: string | null;
          is_living?: boolean | null;
          biography_summary?: string | null;
          notes?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          created_at?: string;
        };
        Update: {
          person_id?: string | null;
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
          bansha_number?: string | null;
          gender?: string | null;
          is_living?: boolean | null;
          biography_summary?: string | null;
          notes?: string | null;
          updated_at?: string;
          updated_by?: string | null;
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
          description: string | null;
          changes: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_admin_id?: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          description?: string | null;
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
    Functions: {
      get_current_admin_profile: {
        Args: Record<string, never>;
        Returns: Array<{
          id: string;
          auth_user_id: string;
          role: AdminRole;
          display_name: string;
          is_active: boolean;
          created_at: string;
        }>;
      };
      get_admin_dashboard_stats: {
        Args: Record<string, never>;
        Returns: Record<string, number | null>;
      };
      approve_submission: {
        Args: { p_submission_id: string; p_reviewer_notes?: string };
        Returns: Record<string, unknown>;
      };
      transition_submission_status: {
        Args: { p_submission_id: string; p_new_status: string; p_reason?: string };
        Returns: Database['public']['Tables']['submissions']['Row'];
      };
      update_submission_admin: {
        Args: {
          p_submission_id: string;
          p_submission_patch?: Record<string, unknown>;
          p_member_patches?: Array<Record<string, unknown>>;
        };
        Returns: Database['public']['Tables']['submissions']['Row'];
      };
      update_person_admin: {
        Args: {
          p_person_id: string;
          p_person_patch: Record<string, unknown>;
          p_private_patch?: Record<string, unknown>;
        };
        Returns: Database['public']['Tables']['persons']['Row'];
      };
      archive_person_admin: {
        Args: { p_person_id: string; p_reason?: string };
        Returns: Database['public']['Tables']['persons']['Row'];
      };
      create_person_admin: {
        Args: {
          p_person_data: Record<string, unknown>;
          p_private_data?: Record<string, unknown>;
        };
        Returns: Database['public']['Tables']['persons']['Row'];
      };
      reorder_siblings_admin: {
        Args: {
          p_parent_id: string;
          p_ordered_child_ids: string[];
        };
        Returns: Array<Database['public']['Tables']['persons']['Row']>;
      };
    };
    Enums: Record<string, never>;
  };
}
