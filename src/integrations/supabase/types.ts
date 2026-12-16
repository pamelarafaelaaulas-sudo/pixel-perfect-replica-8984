export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activity_credits: {
        Row: {
          created_at: string
          group_id: string
          kind: string
          points: number
          ref_date: string
          student_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          kind: string
          points: number
          ref_date: string
          student_id: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          kind?: string
          points?: number
          ref_date?: string
          student_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_credits_student_id_teacher_id_fkey"
            columns: ["student_id", "teacher_id"]
            isOneToOne: false
            referencedRelation: "reward_wallets"
            referencedColumns: ["student_id", "teacher_id"]
          },
        ]
      }
      ai_evaluations: {
        Row: {
          created_at: string
          criteria: NonNullable<Json>
          evaluated_text: string
          group_id: string
          id: string
          overall: number
          phase_number: number
          project_id: string
          requested_by: string | null
          summary: string
          tips: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criteria?: NonNullable<Json>
          evaluated_text?: string
          group_id: string
          id?: string
          overall: number
          phase_number: number
          project_id: string
          requested_by?: string | null
          summary?: string
          tips?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          criteria?: NonNullable<Json>
          evaluated_text?: string
          group_id?: string
          id?: string
          overall?: number
          phase_number?: number
          project_id?: string
          requested_by?: string | null
          summary?: string
          tips?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ai_evaluations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_evaluations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_evaluations_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_comparisons: {
        Row: {
          addressed: NonNullable<Json>
          change_percent: number
          changed: NonNullable<Json>
          created_at: string
          group_id: string
          id: string
          pending: NonNullable<Json>
          project_id: string
          requested_by: string | null
          response_matches: boolean | null
          response_note: string
          review_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          addressed?: NonNullable<Json>
          change_percent?: number
          changed?: NonNullable<Json>
          created_at?: string
          group_id: string
          id?: string
          pending?: NonNullable<Json>
          project_id: string
          requested_by?: string | null
          response_matches?: boolean | null
          response_note?: string
          review_id: string
          summary?: string
        }
        Update: {
          addressed?: NonNullable<Json>
          change_percent?: number
          changed?: NonNullable<Json>
          created_at?: string
          group_id?: string
          id?: string
          pending?: NonNullable<Json>
          project_id?: string
          requested_by?: string | null
          response_matches?: boolean | null
          response_note?: string
          review_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "banner_comparisons_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banner_comparisons_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banner_comparisons_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: true
            referencedRelation: "banner_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_diagnoses: {
        Row: {
          axes: NonNullable<Json>
          created_at: string
          critical: boolean
          feedback: NonNullable<Json>
          file_name: string | null
          file_path: string | null
          group_id: string
          id: string
          project_id: string
          requested_by: string | null
          total: number
          version: number
        }
        ComputedFields: never
        Insert: {
          axes?: NonNullable<Json>
          created_at?: string
          critical?: boolean
          feedback?: NonNullable<Json>
          file_name?: string | null
          file_path?: string | null
          group_id: string
          id?: string
          project_id: string
          requested_by?: string | null
          total?: number
          version?: number
        }
        Update: {
          axes?: NonNullable<Json>
          created_at?: string
          critical?: boolean
          feedback?: NonNullable<Json>
          file_name?: string | null
          file_path?: string | null
          group_id?: string
          id?: string
          project_id?: string
          requested_by?: string | null
          total?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "banner_diagnoses_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banner_diagnoses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_drive_files: {
        Row: {
          drive_file_id: string
          group_id: string
          project_id: string
          source_path: string
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          drive_file_id: string
          group_id: string
          project_id: string
          source_path: string
          synced_at?: string
        }
        Update: {
          drive_file_id?: string
          group_id?: string
          project_id?: string
          source_path?: string
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "banner_drive_files_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banner_drive_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_post_its: {
        Row: {
          created_at: string
          created_by: string
          file_path: string
          group_id: string
          id: string
          note: string
          project_id: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          file_path: string
          group_id: string
          id?: string
          note: string
          project_id: string
          x: number
          y: number
        }
        Update: {
          created_at?: string
          created_by?: string
          file_path?: string
          group_id?: string
          id?: string
          note?: string
          project_id?: string
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "banner_post_its_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banner_post_its_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_print_approvals: {
        Row: {
          approved_at: string
          approved_by: string
          file_name: string | null
          file_path: string
          group_id: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string
          approved_by: string
          file_name?: string | null
          file_path: string
          group_id: string
          project_id: string
        }
        Update: {
          approved_at?: string
          approved_by?: string
          file_name?: string | null
          file_path?: string
          group_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "banner_print_approvals_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banner_print_approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      banner_reviews: {
        Row: {
          annotated_file_name: string | null
          annotated_file_path: string | null
          created_at: string
          group_id: string
          id: string
          notes: string
          project_id: string
          resubmit_due_at: string
          resubmitted_at: string | null
          resubmitted_by: string | null
          resubmitted_file_name: string | null
          resubmitted_file_path: string | null
          reviewed_file_name: string | null
          reviewed_file_path: string | null
          round: number
          student_response: string | null
          teacher_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          annotated_file_name?: string | null
          annotated_file_path?: string | null
          created_at?: string
          group_id: string
          id?: string
          notes?: string
          project_id: string
          resubmit_due_at: string
          resubmitted_at?: string | null
          resubmitted_by?: string | null
          resubmitted_file_name?: string | null
          resubmitted_file_path?: string | null
          reviewed_file_name?: string | null
          reviewed_file_path?: string | null
          round?: number
          student_response?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Update: {
          annotated_file_name?: string | null
          annotated_file_path?: string | null
          created_at?: string
          group_id?: string
          id?: string
          notes?: string
          project_id?: string
          resubmit_due_at?: string
          resubmitted_at?: string | null
          resubmitted_by?: string | null
          resubmitted_file_name?: string | null
          resubmitted_file_path?: string | null
          reviewed_file_name?: string | null
          reviewed_file_path?: string | null
          round?: number
          student_response?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "banner_reviews_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banner_reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          banner_instructions: string | null
          banner_sections: string[] | null
          banner_size: string | null
          banner_template_url: string | null
          class_code: string
          code_area_order: string[] | null
          code_label: string | null
          code_order: number | null
          created_at: string
          diary_review_end: string | null
          diary_review_start: string | null
          diary_video_url: string | null
          ethics_form_template_url: string | null
          fair_at: string | null
          fair_name: string
          highlighted_article_url: string | null
          id: string
          late_penalty_per_day: number
          medal_pool: string | null
          name: string
          references_video_url: string | null
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          banner_instructions?: string | null
          banner_sections?: string[] | null
          banner_size?: string | null
          banner_template_url?: string | null
          class_code?: string
          code_area_order?: string[] | null
          code_label?: string | null
          code_order?: number | null
          created_at?: string
          diary_review_end?: string | null
          diary_review_start?: string | null
          diary_video_url?: string | null
          ethics_form_template_url?: string | null
          fair_at?: string | null
          fair_name?: string
          highlighted_article_url?: string | null
          id?: string
          late_penalty_per_day?: number
          medal_pool?: string | null
          name: string
          references_video_url?: string | null
          teacher_id: string
        }
        Update: {
          banner_instructions?: string | null
          banner_sections?: string[] | null
          banner_size?: string | null
          banner_template_url?: string | null
          class_code?: string
          code_area_order?: string[] | null
          code_label?: string | null
          code_order?: number | null
          created_at?: string
          diary_review_end?: string | null
          diary_review_start?: string | null
          diary_video_url?: string | null
          ethics_form_template_url?: string | null
          fair_at?: string | null
          fair_name?: string
          highlighted_article_url?: string | null
          id?: string
          late_penalty_per_day?: number
          medal_pool?: string | null
          name?: string
          references_video_url?: string | null
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      diary_ai_evaluations: {
        Row: {
          axes: NonNullable<Json>
          comparison: string
          created_at: string
          group_id: string
          id: string
          reference_submission_id: string | null
          score: number | null
          submission_id: string
          validated: boolean
        }
        ComputedFields: never
        Insert: {
          axes: NonNullable<Json>
          comparison: string
          created_at?: string
          group_id: string
          id?: string
          reference_submission_id?: string | null
          score?: number | null
          submission_id: string
          validated: boolean
        }
        Update: {
          axes?: NonNullable<Json>
          comparison?: string
          created_at?: string
          group_id?: string
          id?: string
          reference_submission_id?: string | null
          score?: number | null
          submission_id?: string
          validated?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "diary_ai_evaluations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_ai_evaluations_reference_submission_id_fkey"
            columns: ["reference_submission_id"]
            isOneToOne: false
            referencedRelation: "diary_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_ai_evaluations_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: true
            referencedRelation: "diary_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      diary_entries: {
        Row: {
          audio_path: string | null
          content: string
          created_at: string
          entry_date: string
          group_id: string
          id: string
          kind: string
          photo_path: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          audio_path?: string | null
          content: string
          created_at?: string
          entry_date?: string
          group_id: string
          id?: string
          kind?: string
          photo_path?: string | null
          student_id: string
        }
        Update: {
          audio_path?: string | null
          content?: string
          created_at?: string
          entry_date?: string
          group_id?: string
          id?: string
          kind?: string
          photo_path?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diary_entries_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      diary_gold_standards: {
        Row: {
          entries_snapshot: NonNullable<Json>
          group_id: string
          selected_at: string
          submission_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          entries_snapshot: NonNullable<Json>
          group_id: string
          selected_at?: string
          submission_id: string
          teacher_id: string
        }
        Update: {
          entries_snapshot?: NonNullable<Json>
          group_id?: string
          selected_at?: string
          submission_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diary_gold_standards_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_gold_standards_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "diary_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_gold_standards_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      diary_grades: {
        Row: {
          feedback: string | null
          group_id: string
          id: string
          score: number
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          feedback?: string | null
          group_id: string
          id?: string
          score: number
          student_id: string
          updated_at?: string
        }
        Update: {
          feedback?: string | null
          group_id?: string
          id?: string
          score?: number
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diary_grades_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_grades_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      diary_submissions: {
        Row: {
          ai_feedback: string | null
          ai_status: string
          approval_source: string
          diary_student_id: string
          entries_snapshot: NonNullable<Json>
          group_id: string
          id: string
          leader_student_id: string
          photo_validation: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          submitted_by: string
          teacher_note: string | null
        }
        ComputedFields: never
        Insert: {
          ai_feedback?: string | null
          ai_status?: string
          approval_source?: string
          diary_student_id: string
          entries_snapshot: NonNullable<Json>
          group_id: string
          id?: string
          leader_student_id: string
          photo_validation?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitted_by: string
          teacher_note?: string | null
        }
        Update: {
          ai_feedback?: string | null
          ai_status?: string
          approval_source?: string
          diary_student_id?: string
          entries_snapshot?: NonNullable<Json>
          group_id?: string
          id?: string
          leader_student_id?: string
          photo_validation?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitted_by?: string
          teacher_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diary_submissions_diary_student_id_fkey"
            columns: ["diary_student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_submissions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_submissions_leader_student_id_fkey"
            columns: ["leader_student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_submissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fair_approvals: {
        Row: {
          decided_at: string
          docs_due_at: string | null
          group_id: string
          note: string | null
          status: string
          teacher_id: string | null
        }
        ComputedFields: never
        Insert: {
          decided_at?: string
          docs_due_at?: string | null
          group_id: string
          note?: string | null
          status?: string
          teacher_id?: string | null
        }
        Update: {
          decided_at?: string
          docs_due_at?: string | null
          group_id?: string
          note?: string | null
          status?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fair_approvals_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      fair_attendees: {
        Row: {
          birth_date: string | null
          cpf: string
          dietary: string | null
          full_name: string
          group_id: string
          guardian_name: string | null
          guardian_phone: string | null
          image_term_name: string | null
          image_term_path: string | null
          image_term_uploaded_at: string | null
          shirt_size: string
          student_id: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          cpf: string
          dietary?: string | null
          full_name: string
          group_id: string
          guardian_name?: string | null
          guardian_phone?: string | null
          image_term_name?: string | null
          image_term_path?: string | null
          image_term_uploaded_at?: string | null
          shirt_size: string
          student_id: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          birth_date?: string | null
          cpf?: string
          dietary?: string | null
          full_name?: string
          group_id?: string
          guardian_name?: string | null
          guardian_phone?: string | null
          image_term_name?: string | null
          image_term_path?: string | null
          image_term_uploaded_at?: string | null
          shirt_size?: string
          student_id?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fair_attendees_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fair_attendees_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fair_doc_templates: {
        Row: {
          doc_type: string
          file_name: string
          file_path: string
          teacher_id: string
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          doc_type: string
          file_name: string
          file_path: string
          teacher_id: string
          uploaded_at?: string
        }
        Update: {
          doc_type?: string
          file_name?: string
          file_path?: string
          teacher_id?: string
          uploaded_at?: string
        }
        Relationships: []
      }
      fair_documents: {
        Row: {
          doc_type: string
          file_name: string
          file_path: string
          group_id: string
          id: string
          status: string
          teacher_note: string | null
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          doc_type: string
          file_name: string
          file_path: string
          group_id: string
          id?: string
          status?: string
          teacher_note?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          doc_type?: string
          file_name?: string
          file_path?: string
          group_id?: string
          id?: string
          status?: string
          teacher_note?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fair_documents_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      grades: {
        Row: {
          created_at: string
          feedback: string | null
          group_id: string
          id: string
          is_reference_ten: boolean
          score: number
          trimester: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback?: string | null
          group_id: string
          id?: string
          is_reference_ten?: boolean
          score: number
          trimester: number
        }
        Update: {
          created_at?: string
          feedback?: string | null
          group_id?: string
          id?: string
          is_reference_ten?: boolean
          score?: number
          trimester?: number
        }
        Relationships: [
          {
            foreignKeyName: "grades_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_assistant_messages: {
        Row: {
          author_id: string | null
          content: string
          created_at: string
          group_id: string
          id: string
          mode: string
          role: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          content: string
          created_at?: string
          group_id: string
          id?: string
          mode?: string
          role: string
        }
        Update: {
          author_id?: string | null
          content?: string
          created_at?: string
          group_id?: string
          id?: string
          mode?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_assistant_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_checkins: {
        Row: {
          blocker: string
          created_at: string
          group_id: string
          id: string
          next_step: string
          progress: string
          student_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          blocker?: string
          created_at?: string
          group_id: string
          id?: string
          next_step?: string
          progress: string
          student_id: string
          week_start: string
        }
        Update: {
          blocker?: string
          created_at?: string
          group_id?: string
          id?: string
          next_step?: string
          progress?: string
          student_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_checkins_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_checkins_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          class_id: string
          group_id: string
          id: string
          joined_at: string
          student_id: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          group_id: string
          id?: string
          joined_at?: string
          student_id: string
          whatsapp: string
        }
        Update: {
          class_id?: string
          group_id?: string
          id?: string
          joined_at?: string
          student_id?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_notebook_entries: {
        Row: {
          category: string | null
          content: string
          created_at: string
          created_by: string
          group_id: string
          id: string
          kind: string
          title: string
          updated_at: string
          updated_by: string
          url: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content?: string
          created_at?: string
          created_by?: string
          group_id: string
          id?: string
          kind: string
          title: string
          updated_at?: string
          updated_by?: string
          url?: string | null
          version?: number
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          created_by?: string
          group_id?: string
          id?: string
          kind?: string
          title?: string
          updated_at?: string
          updated_by?: string
          url?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "group_notebook_entries_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_responsibilities: {
        Row: {
          diary_student_id: string | null
          group_id: string
          leader_student_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          diary_student_id?: string | null
          group_id: string
          leader_student_id?: string | null
          updated_at?: string
        }
        Update: {
          diary_student_id?: string | null
          group_id?: string
          leader_student_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_responsibilities_diary_student_id_fkey"
            columns: ["diary_student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_responsibilities_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_responsibilities_leader_student_id_fkey"
            columns: ["leader_student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          class_id: string
          created_at: string
          group_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          group_name: string
          id?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          group_name?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "groups_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_bank: {
        Row: {
          area: string
          bncc: string[]
          created_at: string
          id: string
          question: string
          summary: string
          teacher_id: string
          theme: string
          year: number
        }
        ComputedFields: never
        Insert: {
          area: string
          bncc?: string[]
          created_at?: string
          id?: string
          question?: string
          summary?: string
          teacher_id: string
          theme: string
          year?: number
        }
        Update: {
          area?: string
          bncc?: string[]
          created_at?: string
          id?: string
          question?: string
          summary?: string
          teacher_id?: string
          theme?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "idea_bank_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mentorship_credits: {
        Row: {
          activity_id: string
          created_at: string
          points: number
          student_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          created_at?: string
          points?: number
          student_id: string
          teacher_id: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          points?: number
          student_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mentorship_credits_student_id_teacher_id_fkey"
            columns: ["student_id", "teacher_id"]
            isOneToOne: false
            referencedRelation: "reward_wallets"
            referencedColumns: ["student_id", "teacher_id"]
          },
        ]
      }
      monitor_activities: {
        Row: {
          abnt_checked: boolean
          assignment_id: string
          audio_path: string | null
          created_at: string
          files_checked: boolean
          group_id: string
          id: string
          kind: string
          monitor_id: string
          notes: string
          photo_path: string | null
          questions: string
          status: string
          teacher_id: string
          teacher_note: string
          validated_at: string | null
        }
        ComputedFields: never
        Insert: {
          abnt_checked?: boolean
          assignment_id: string
          audio_path?: string | null
          created_at?: string
          files_checked?: boolean
          group_id: string
          id?: string
          kind: string
          monitor_id: string
          notes: string
          photo_path?: string | null
          questions?: string
          status?: string
          teacher_id: string
          teacher_note?: string
          validated_at?: string | null
        }
        Update: {
          abnt_checked?: boolean
          assignment_id?: string
          audio_path?: string | null
          created_at?: string
          files_checked?: boolean
          group_id?: string
          id?: string
          kind?: string
          monitor_id?: string
          notes?: string
          photo_path?: string | null
          questions?: string
          status?: string
          teacher_id?: string
          teacher_note?: string
          validated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "monitor_activities_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "monitor_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitor_activities_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitor_activities_monitor_id_fkey"
            columns: ["monitor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitor_activities_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      monitor_assignments: {
        Row: {
          active: boolean
          created_at: string
          elementary_year: number | null
          group_id: string
          id: string
          monitor_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          elementary_year?: number | null
          group_id: string
          id?: string
          monitor_id: string
          teacher_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          elementary_year?: number | null
          group_id?: string
          id?: string
          monitor_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitor_assignments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitor_assignments_teacher_id_monitor_id_fkey"
            columns: ["teacher_id", "monitor_id"]
            isOneToOne: false
            referencedRelation: "monitor_enrollments"
            referencedColumns: ["teacher_id", "monitor_id"]
          },
        ]
      }
      monitor_enrollments: {
        Row: {
          active: boolean
          high_school_year: number
          monitor_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          high_school_year?: number
          monitor_id: string
          teacher_id: string
        }
        Update: {
          active?: boolean
          high_school_year?: number
          monitor_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitor_enrollments_monitor_id_fkey"
            columns: ["monitor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitor_enrollments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      monitor_invites: {
        Row: {
          code: string
          created_at: string
          id: string
          teacher_id: string
          used_at: string | null
          used_by: string | null
          used_by_name: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          id?: string
          teacher_id: string
          used_at?: string | null
          used_by?: string | null
          used_by_name?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          teacher_id?: string
          used_at?: string | null
          used_by?: string | null
          used_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "monitor_invites_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitor_invites_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      peer_evaluations: {
        Row: {
          created_at: string
          evaluated_student_id: string
          evaluator_student_id: string
          feedback: string | null
          group_id: string
          id: string
          score: number
          trimester: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evaluated_student_id: string
          evaluator_student_id: string
          feedback?: string | null
          group_id: string
          id?: string
          score: number
          trimester: number
        }
        Update: {
          created_at?: string
          evaluated_student_id?: string
          evaluator_student_id?: string
          feedback?: string | null
          group_id?: string
          id?: string
          score?: number
          trimester?: number
        }
        Relationships: [
          {
            foreignKeyName: "peer_evaluations_evaluated_student_id_fkey"
            columns: ["evaluated_student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peer_evaluations_evaluator_student_id_fkey"
            columns: ["evaluator_student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peer_evaluations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      phase_submissions: {
        Row: {
          id: string
          phase_number: number
          project_id: string
          submitted_at: string
          submitted_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          phase_number: number
          project_id: string
          submitted_at?: string
          submitted_by?: string | null
        }
        Update: {
          id?: string
          phase_number?: number
          project_id?: string
          submitted_at?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phase_submissions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phase_submissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: Json | null
          created_at: string
          email: string
          id: string
          name: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          avatar?: Json | null
          created_at?: string
          email: string
          id: string
          name: string
          whatsapp?: string | null
        }
        Update: {
          avatar?: Json | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      project_contributions: {
        Row: {
          char_count_added: number
          edited_at: string
          id: string
          project_id: string
          section_name: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          char_count_added?: number
          edited_at?: string
          id?: string
          project_id: string
          section_name: string
          student_id: string
        }
        Update: {
          char_count_added?: number
          edited_at?: string
          id?: string
          project_id?: string
          section_name?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_contributions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_contributions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          abstract: string | null
          area_code: string | null
          area_subarea: string | null
          banner_canva_url: string | null
          banner_file_hash: string | null
          banner_file_name: string | null
          banner_file_path: string | null
          code_number: number | null
          conclusion: string | null
          current_phase: number
          diary_video_watched_at: string | null
          diary_video_watched_by: string | null
          ethics_biosafety_declared_at: string | null
          ethics_collection: string[]
          ethics_form_url: string | null
          ethics_human_research: boolean | null
          ethics_lab: boolean | null
          ethics_lab_epis: string | null
          ethics_population: number | null
          ethics_review_note: string | null
          ethics_review_status: string | null
          ethics_reviewed_at: string | null
          ethics_sample_size: number | null
          external_fairs: string[]
          external_fairs_interest: boolean
          general_objective: string | null
          group_id: string
          guiding_question: string | null
          id: string
          idea_id: string | null
          institution: string | null
          introduction: string | null
          introduction_charts: NonNullable<Json>
          introduction_tables: NonNullable<Json>
          keywords: string | null
          methodology: string | null
          methodology_charts: NonNullable<Json>
          methodology_tables: NonNullable<Json>
          project_seq: number | null
          references_list: string | null
          results_charts: NonNullable<Json>
          results_discussion: string | null
          results_tables: NonNullable<Json>
          scientific_articles: NonNullable<Json>
          social_application: string | null
          specific_objectives: string | null
          theme: string | null
          title: string | null
          updated_at: string
          article_problem: string | null
        }
        ComputedFields: "article_problem"
        Insert: {
          abstract?: string | null
          area_code?: string | null
          area_subarea?: string | null
          banner_canva_url?: string | null
          banner_file_hash?: string | null
          banner_file_name?: string | null
          banner_file_path?: string | null
          code_number?: number | null
          conclusion?: string | null
          current_phase?: number
          diary_video_watched_at?: string | null
          diary_video_watched_by?: string | null
          ethics_biosafety_declared_at?: string | null
          ethics_collection?: string[]
          ethics_form_url?: string | null
          ethics_human_research?: boolean | null
          ethics_lab?: boolean | null
          ethics_lab_epis?: string | null
          ethics_population?: number | null
          ethics_review_note?: string | null
          ethics_review_status?: string | null
          ethics_reviewed_at?: string | null
          ethics_sample_size?: number | null
          external_fairs?: string[]
          external_fairs_interest?: boolean
          general_objective?: string | null
          group_id: string
          guiding_question?: string | null
          id?: string
          idea_id?: string | null
          institution?: string | null
          introduction?: string | null
          introduction_charts?: NonNullable<Json>
          introduction_tables?: NonNullable<Json>
          keywords?: string | null
          methodology?: string | null
          methodology_charts?: NonNullable<Json>
          methodology_tables?: NonNullable<Json>
          project_seq?: number | null
          references_list?: string | null
          results_charts?: NonNullable<Json>
          results_discussion?: string | null
          results_tables?: NonNullable<Json>
          scientific_articles?: NonNullable<Json>
          social_application?: string | null
          specific_objectives?: string | null
          theme?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          abstract?: string | null
          area_code?: string | null
          area_subarea?: string | null
          banner_canva_url?: string | null
          banner_file_hash?: string | null
          banner_file_name?: string | null
          banner_file_path?: string | null
          code_number?: number | null
          conclusion?: string | null
          current_phase?: number
          diary_video_watched_at?: string | null
          diary_video_watched_by?: string | null
          ethics_biosafety_declared_at?: string | null
          ethics_collection?: string[]
          ethics_form_url?: string | null
          ethics_human_research?: boolean | null
          ethics_lab?: boolean | null
          ethics_lab_epis?: string | null
          ethics_population?: number | null
          ethics_review_note?: string | null
          ethics_review_status?: string | null
          ethics_reviewed_at?: string | null
          ethics_sample_size?: number | null
          external_fairs?: string[]
          external_fairs_interest?: boolean
          general_objective?: string | null
          group_id?: string
          guiding_question?: string | null
          id?: string
          idea_id?: string | null
          institution?: string | null
          introduction?: string | null
          introduction_charts?: NonNullable<Json>
          introduction_tables?: NonNullable<Json>
          keywords?: string | null
          methodology?: string | null
          methodology_charts?: NonNullable<Json>
          methodology_tables?: NonNullable<Json>
          project_seq?: number | null
          references_list?: string | null
          results_charts?: NonNullable<Json>
          results_discussion?: string | null
          results_tables?: NonNullable<Json>
          scientific_articles?: NonNullable<Json>
          social_application?: string | null
          specific_objectives?: string | null
          theme?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "idea_bank"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_credits: {
        Row: {
          created_at: string
          group_id: string
          phase_number: number
          points: number
          student_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          phase_number: number
          points: number
          student_id: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          phase_number?: number
          points?: number
          student_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_credits_student_id_teacher_id_fkey"
            columns: ["student_id", "teacher_id"]
            isOneToOne: false
            referencedRelation: "reward_wallets"
            referencedColumns: ["student_id", "teacher_id"]
          },
        ]
      }
      reward_items: {
        Row: {
          active: boolean
          category: string
          cost: number
          created_at: string
          description: string
          id: string
          image_path: string | null
          name: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          cost: number
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          name: string
          teacher_id: string
        }
        Update: {
          active?: boolean
          category?: string
          cost?: number
          created_at?: string
          description?: string
          id?: string
          image_path?: string | null
          name?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_items_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_orders: {
        Row: {
          class_id: string | null
          class_name: string
          cost: number
          created_at: string
          delivered_at: string | null
          id: string
          item_category: string
          item_id: string | null
          item_name: string
          status: string
          student_id: string
          student_name: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          class_id?: string | null
          class_name: string
          cost: number
          created_at?: string
          delivered_at?: string | null
          id?: string
          item_category?: string
          item_id?: string | null
          item_name: string
          status?: string
          student_id: string
          student_name: string
          teacher_id: string
        }
        Update: {
          class_id?: string | null
          class_name?: string
          cost?: number
          created_at?: string
          delivered_at?: string | null
          id?: string
          item_category?: string
          item_id?: string | null
          item_name?: string
          status?: string
          student_id?: string
          student_name?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_orders_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_orders_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "reward_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_orders_student_id_teacher_id_fkey"
            columns: ["student_id", "teacher_id"]
            isOneToOne: false
            referencedRelation: "reward_wallets"
            referencedColumns: ["student_id", "teacher_id"]
          },
        ]
      }
      reward_wallets: {
        Row: {
          student_id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          student_id: string
          teacher_id: string
        }
        Update: {
          student_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_wallets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_wallets_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      schedules: {
        Row: {
          class_id: string
          due_date: string
          id: string
          phase_name: string
          phase_number: number
        }
        ComputedFields: never
        Insert: {
          class_id: string
          due_date: string
          id?: string
          phase_name: string
          phase_number: number
        }
        Update: {
          class_id?: string
          due_date?: string
          id?: string
          phase_name?: string
          phase_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "schedules_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      student_grade_adjustments: {
        Row: {
          bimester: number
          group_id: string
          id: string
          note: string | null
          points: number
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bimester: number
          group_id: string
          id?: string
          note?: string | null
          points: number
          student_id: string
          updated_at?: string
        }
        Update: {
          bimester?: number
          group_id?: string
          id?: string
          note?: string | null
          points?: number
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_grade_adjustments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_grade_adjustments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_invites: {
        Row: {
          code: string
          created_at: string
          created_by: string
          id: string
          used_at: string | null
          used_by: string | null
          used_by_name: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          created_by: string
          id?: string
          used_at?: string | null
          used_by?: string | null
          used_by_name?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          id?: string
          used_at?: string | null
          used_by?: string | null
          used_by_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_invites_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          body: string | null
          class_id: string | null
          created_at: string
          days_left: number | null
          delivered_at: string | null
          due_date: string | null
          error: string | null
          failed_at: string | null
          group_id: string | null
          id: string
          kind: string
          phase_number: number
          phone: string
          read_at: string | null
          sent_at: string | null
          status: string
          student_id: string | null
          student_name: string
          teacher_id: string
          trigger: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          class_id?: string | null
          created_at?: string
          days_left?: number | null
          delivered_at?: string | null
          due_date?: string | null
          error?: string | null
          failed_at?: string | null
          group_id?: string | null
          id?: string
          kind?: string
          phase_number: number
          phone: string
          read_at?: string | null
          sent_at?: string | null
          status?: string
          student_id?: string | null
          student_name?: string
          teacher_id: string
          trigger: string
          wa_message_id?: string | null
        }
        Update: {
          body?: string | null
          class_id?: string | null
          created_at?: string
          days_left?: number | null
          delivered_at?: string | null
          due_date?: string | null
          error?: string | null
          failed_at?: string | null
          group_id?: string | null
          id?: string
          kind?: string
          phase_number?: number
          phone?: string
          read_at?: string | null
          sent_at?: string | null
          status?: string
          student_id?: string | null
          student_name?: string
          teacher_id?: string
          trigger?: string
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_settings: {
        Row: {
          auto_enabled: boolean
          interval_days: number
          last_auto_run_at: string | null
          teacher_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_enabled?: boolean
          interval_days?: number
          last_auto_run_at?: string | null
          teacher_id: string
          updated_at?: string
        }
        Update: {
          auto_enabled?: boolean
          interval_days?: number
          last_auto_run_at?: string | null
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_settings_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_webhook_events: {
        Row: {
          attempts: number
          delivery_id: string
          event: string
          id: string
          last_attempt_at: string | null
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          delivery_id: string
          event: string
          id?: string
          last_attempt_at?: string | null
          payload: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Update: {
          attempts?: number
          delivery_id?: string
          event?: string
          id?: string
          last_attempt_at?: string | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Relationships: []
      }
      written_comparisons: {
        Row: {
          addressed: NonNullable<Json>
          change_percent: number
          changed: NonNullable<Json>
          created_at: string
          group_id: string
          id: string
          improvement_score: number
          pending: NonNullable<Json>
          phase_number: number
          project_id: string
          requested_by: string | null
          response_matches: boolean | null
          response_note: string
          review_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          addressed?: NonNullable<Json>
          change_percent?: number
          changed?: NonNullable<Json>
          created_at?: string
          group_id: string
          id?: string
          improvement_score?: number
          pending?: NonNullable<Json>
          phase_number: number
          project_id: string
          requested_by?: string | null
          response_matches?: boolean | null
          response_note?: string
          review_id: string
          summary?: string
        }
        Update: {
          addressed?: NonNullable<Json>
          change_percent?: number
          changed?: NonNullable<Json>
          created_at?: string
          group_id?: string
          id?: string
          improvement_score?: number
          pending?: NonNullable<Json>
          phase_number?: number
          project_id?: string
          requested_by?: string | null
          response_matches?: boolean | null
          response_note?: string
          review_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "written_comparisons_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "written_comparisons_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "written_comparisons_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: true
            referencedRelation: "written_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      written_reviews: {
        Row: {
          created_at: string
          group_id: string
          id: string
          notes: string
          phase_number: number
          project_id: string
          resubmit_due_at: string
          resubmitted_at: string | null
          resubmitted_by: string | null
          resubmitted_text: string | null
          reviewed_text: string
          round: number
          student_response: string | null
          teacher_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          notes?: string
          phase_number: number
          project_id: string
          resubmit_due_at: string
          resubmitted_at?: string | null
          resubmitted_by?: string | null
          resubmitted_text?: string | null
          reviewed_text?: string
          round?: number
          student_response?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          notes?: string
          phase_number?: number
          project_id?: string
          resubmit_due_at?: string
          resubmitted_at?: string | null
          resubmitted_by?: string | null
          resubmitted_text?: string | null
          reviewed_text?: string
          round?: number
          student_response?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "written_reviews_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "written_reviews_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ai_text_marker: { Args: { _t: string }; Returns: boolean }
      apply_whatsapp_status: {
        Args: { _at: string; _error: string; _status: string; _wa_id: string }
        Returns: boolean
      }
      article_problem: {
        Args: {
          _p: Omit<
            Database["public"]["Tables"]["projects"]["Row"],
            Database["public"]["Tables"]["projects"]["ComputedFields"]
          >
        }
        Returns: string
      }
      assign_monitor: {
        Args: {
          _elementary_year?: number
          _group_id: string
          _monitor_id: string
        }
        Returns: undefined
      }
      banner_group: { Args: { _name: string }; Returns: string }
      can_edit_banner: { Args: { _group_id: string }; Returns: boolean }
      can_join_group_topic: { Args: { _topic: string }; Returns: boolean }
      canva_design_id: { Args: { _url: string }; Returns: string }
      checkin_meaningful_words: { Args: { _t: string }; Returns: number }
      cited_work_count: { Args: { _t: string }; Returns: number }
      class_medal_deliveries: {
        Args: { _class_id: string }
        Returns: {
          group_id: string
          phase_number: number
          submitted_at: string
        }[]
      }
      consume_monitor_invite: {
        Args: { _code: string; _user_id: string }
        Returns: boolean
      }
      consume_teacher_invite: {
        Args: { _code: string; _user_id: string }
        Returns: boolean
      }
      create_group: {
        Args: {
          _area: string
          _code: string
          _group_name: string
          _whatsapp: string
        }
        Returns: string
      }
      credit_team_activity: {
        Args: {
          _group_id: string
          _kind: string
          _points: number
          _ref_date: string
        }
        Returns: undefined
      }
      delete_group: { Args: { _group_id: string }; Returns: undefined }
      deliver_reward: { Args: { _order_id: string }; Returns: undefined }
      ethics_extra_problem: {
        Args: {
          _p: Omit<
            Database["public"]["Tables"]["projects"]["Row"],
            Database["public"]["Tables"]["projects"]["ComputedFields"]
          >
          _phase: number
        }
        Returns: string
      }
      fair_approved: { Args: { _group_id: string }; Returns: boolean }
      find_class: {
        Args: { _code: string }
        Returns: {
          id: string
          name: string
          teacher_name: string
        }[]
      }
      first_missing_reference: {
        Args: { _cited: string; _refs: string }
        Returns: string
      }
      fold_text: { Args: { _t: string }; Returns: string }
      group_ai_suggestions: {
        Args: { _group_id: string }
        Returns: {
          created_at: string
          criteria: Json
          id: string
          phase_number: number
          requested_by: string
          summary: string
          tips: Json
        }[]
      }
      group_banner_diagnoses: {
        Args: { _group_id: string }
        Returns: {
          created_at: string
          feedback: Json
          file_name: string
          file_path: string
          id: string
          version: number
        }[]
      }
      has_author_date_citation: { Args: { _t: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      idea_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          class_id: string
          class_name: string
          group_id: string
          group_name: string
          idea_id: string
        }[]
      }
      is_class_student: { Args: { _class_id: string }; Returns: boolean }
      is_google_form_url: { Args: { _url: string }; Returns: boolean }
      is_group_member: { Args: { _group_id: string }; Returns: boolean }
      is_invite_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_teacher: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_valid_br_mobile: { Args: { _raw: string }; Returns: boolean }
      join_group: {
        Args: { _group_id: string; _whatsapp: string }
        Returns: string
      }
      list_class_groups: {
        Args: { _code: string }
        Returns: {
          group_id: string
          group_name: string
          member_count: number
        }[]
      }
      medal_pool_deliveries: {
        Args: { _class_id: string }
        Returns: {
          class_id: string
          due_date: string
          group_id: string
          phase_number: number
          submitted_at: string
        }[]
      }
      medal_scoreboard: {
        Args: { _class_id?: string }
        Returns: {
          class_id: string
          class_name: string
          group_id: string
          group_name: string
          kind: string
          phase_number: number
          pool_key: string
          submitted_at: string
        }[]
      }
      monitor_group_detail: { Args: { _group_id: string }; Returns: Json }
      monitor_workspace: { Args: Record<PropertyKey, never>; Returns: Json }
      monitors_group: { Args: { _group_id: string }; Returns: boolean }
      move_member: {
        Args: { _member_id: string; _target_group_id: string }
        Returns: undefined
      }
      my_monitors: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          monitor_id: string
          name: string
        }[]
      }
      normalized_text: { Args: { _t: string }; Returns: string }
      phase_rule_problem: {
        Args: {
          _p: Omit<
            Database["public"]["Tables"]["projects"]["Row"],
            Database["public"]["Tables"]["projects"]["ComputedFields"]
          >
          _phase: number
        }
        Returns: string
      }
      phase_rule_problem_base: {
        Args: {
          _p: Omit<
            Database["public"]["Tables"]["projects"]["Row"],
            Database["public"]["Tables"]["projects"]["ComputedFields"]
          >
          _phase: number
        }
        Returns: string
      }
      project_group: { Args: { _project_id: string }; Returns: string }
      record_monitor_activity: {
        Args: {
          _abnt?: boolean
          _assignment_id: string
          _audio?: string
          _files?: boolean
          _kind: string
          _notes: string
          _photo?: string
          _questions?: string
        }
        Returns: string
      }
      redeem_monitor_invite: { Args: { _code: string }; Returns: undefined }
      redeem_reward: { Args: { _item_id: string }; Returns: string }
      redeem_teacher_invite: { Args: { _code: string }; Returns: undefined }
      reference_is_missing: {
        Args: { _authors: string; _lines: string[]; _year: string }
        Returns: boolean
      }
      refresh_group_name: { Args: { _group_id: string }; Returns: undefined }
      remove_monitor_assignment: { Args: { _id: string }; Returns: undefined }
      renumber_projects:
        | { Args: { _class_ids: string[] }; Returns: number }
        | {
            Args: { _area_codes: string[]; _class_ids: string[] }
            Returns: number
          }
      resubmit_banner:
        | {
            Args: {
              _hash: string
              _name: string
              _path: string
              _review_id: string
            }
            Returns: string
          }
        | {
            Args: {
              _hash: string
              _name: string
              _path: string
              _response: string
              _review_id: string
            }
            Returns: string
          }
      resubmit_written: {
        Args: { _response: string; _review_id: string }
        Returns: string
      }
      review_group_diary: {
        Args: { _approve: boolean; _note?: string; _submission_id: string }
        Returns: undefined
      }
      seed_teacher_ideas: { Args: { _teacher: string }; Returns: undefined }
      set_diary_gold_standard: {
        Args: { _submission_id: string }
        Returns: undefined
      }
      shares_group_with: { Args: { _other: string }; Returns: boolean }
      submit_group_checkin: {
        Args: {
          _blocker: string
          _group_id: string
          _next_step: string
          _progress: string
        }
        Returns: undefined
      }
      submit_group_diary: { Args: { _group_id: string }; Returns: string }
      submit_phase: { Args: { _project_id: string }; Returns: number }
      sync_reward_wallets: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          earned: number
          spent: number
          teacher_id: string
          teacher_name: string
        }[]
      }
      teaches_class: { Args: { _class_id: string }; Returns: boolean }
      teaches_group: { Args: { _group_id: string }; Returns: boolean }
      teaches_student: { Args: { _student_id: string }; Returns: boolean }
      transfer_group: {
        Args: { _class_id: string; _group_id: string }
        Returns: undefined
      }
      validate_monitor_activity: {
        Args: { _approve: boolean; _id: string; _note?: string }
        Returns: undefined
      }
      word_count: { Args: { _t: string }; Returns: number }
      written_phase_text: {
        Args: {
          _p: Omit<
            Database["public"]["Tables"]["projects"]["Row"],
            Database["public"]["Tables"]["projects"]["ComputedFields"]
          >
          _phase: number
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "teacher" | "student" | "monitor"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["teacher", "student", "monitor"],
    },
  },
} as const
