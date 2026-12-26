export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          email: string | null
          login_id: string | null
          program: string | null
          year_of_study: number | null
          department: string | null
          academic_year: number | null
          previous_internship: boolean | null
          previous_professional_training: boolean | null
          digital_learning_exposure: boolean | null
          pseudonymous_participant_code: string | null
          role: 'student' | 'admin'
          consent_given: boolean
          consent_given_at: string | null
          consent_version: string | null
          created_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          email?: string | null
          login_id?: string | null
          program?: string | null
          year_of_study?: number | null
          department?: string | null
          academic_year?: number | null
          previous_internship?: boolean | null
          previous_professional_training?: boolean | null
          digital_learning_exposure?: boolean | null
          pseudonymous_participant_code?: string | null
          role?: 'student' | 'admin'
          consent_given?: boolean
          consent_given_at?: string | null
          consent_version?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          email?: string | null
          login_id?: string | null
          program?: string | null
          year_of_study?: number | null
          department?: string | null
          academic_year?: number | null
          previous_internship?: boolean | null
          previous_professional_training?: boolean | null
          digital_learning_exposure?: boolean | null
          pseudonymous_participant_code?: string | null
          role?: 'student' | 'admin'
          consent_given?: boolean
          consent_given_at?: string | null
          consent_version?: string | null
          created_at?: string
        }
      }
      assessments: {
        Row: {
          id: string
          user_id: string
          status: 'in_progress' | 'completed'
          started_at: string
          completed_at: string | null
          score: number | null
          category_scores: Json
          question_limit: number
          question_ids: string[]
          option_orders: Json
          attempt_type: 'practice' | 'formal'
          instrument_version: string
          is_primary_research_attempt: boolean
        }
        Insert: {
          id?: string
          user_id: string
          status?: 'in_progress' | 'completed'
          started_at?: string
          completed_at?: string | null
          score?: number | null
          category_scores?: Json
          question_limit?: number
          question_ids?: string[]
          option_orders?: Json
          attempt_type?: 'practice' | 'formal'
          instrument_version?: string
          is_primary_research_attempt?: boolean
        }
        Update: {
          id?: string
          user_id?: string
          status?: 'in_progress' | 'completed'
          started_at?: string
          completed_at?: string | null
          score?: number | null
          category_scores?: Json
          question_limit?: number
          question_ids?: string[]
          option_orders?: Json
          attempt_type?: 'practice' | 'formal'
          instrument_version?: string
          is_primary_research_attempt?: boolean
        }
        Relationships: []
      }
      assessment_instruments: {
        Row: {
          version: string
          title: string
          bank_type: 'formal' | 'practice'
          status: 'draft' | 'active' | 'archived'
          review_status: 'pending' | 'expert_reviewed' | 'pilot_tested'
          content_hash: string | null
          created_at: string
          approved_at: string | null
          approved_by: string | null
        }
        Insert: {
          version: string
          title: string
          bank_type: 'formal' | 'practice'
          status: 'draft' | 'active' | 'archived'
          review_status: 'pending' | 'expert_reviewed' | 'pilot_tested'
          content_hash?: string | null
          created_at?: string
          approved_at?: string | null
          approved_by?: string | null
        }
        Update: {
          title?: string
          bank_type?: 'formal' | 'practice'
          status?: 'draft' | 'active' | 'archived'
          review_status?: 'pending' | 'expert_reviewed' | 'pilot_tested'
          content_hash?: string | null
          approved_at?: string | null
          approved_by?: string | null
        }
        Relationships: []
      }
      survey_responses: {
        Row: {
          id: string
          user_id: string
          uses_platforms: boolean
          platforms: string[]
          frequency: string
          hours_per_week: string
          completed_course: boolean
          applied_knowledge: boolean
          main_reason: string
          perceived_usefulness: number
          primary_platform: string | null
          course_subject_categories: string[]
          preferred_learning_format: string | null
          academic_background: Json
          learning_behaviour: Json
          career_preparedness: Json
          certification: Json
          legal_awareness: Json
          barriers: Json
          methodology_version: string
          updated_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          uses_platforms: boolean
          platforms?: string[]
          frequency: string
          hours_per_week: string
          completed_course: boolean
          applied_knowledge: boolean
          main_reason: string
          perceived_usefulness: number
          primary_platform?: string | null
          course_subject_categories?: string[]
          preferred_learning_format?: string | null
          academic_background?: Json
          learning_behaviour?: Json
          career_preparedness?: Json
          certification?: Json
          legal_awareness?: Json
          barriers?: Json
          methodology_version?: string
          updated_at?: string
          created_at?: string
        }
        Update: {
          uses_platforms?: boolean
          platforms?: string[]
          frequency?: string
          hours_per_week?: string
          completed_course?: boolean
          applied_knowledge?: boolean
          main_reason?: string
          perceived_usefulness?: number
          primary_platform?: string | null
          course_subject_categories?: string[]
          preferred_learning_format?: string | null
          academic_background?: Json
          learning_behaviour?: Json
          career_preparedness?: Json
          certification?: Json
          legal_awareness?: Json
          barriers?: Json
          methodology_version?: string
          updated_at?: string
        }
        Relationships: []
      }
      mcq_questions: {
        Row: {
          id: string
          category: string
          question_text: string
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          correct_option: 'A' | 'B' | 'C' | 'D'
          instrument_version: string
          bank_type: 'formal' | 'practice'
          question_number: number | null
          skill_tag: string | null
          difficulty: string | null
          rationale: string | null
          status: 'draft' | 'active' | 'archived'
          review_status: 'pending' | 'expert_reviewed' | 'pilot_tested'
          created_at: string
        }
        Insert: {
          id?: string
          category: string
          question_text: string
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          correct_option: 'A' | 'B' | 'C' | 'D'
          instrument_version?: string
          bank_type?: 'formal' | 'practice'
          question_number?: number | null
          skill_tag?: string | null
          difficulty?: string | null
          rationale?: string | null
          status?: 'draft' | 'active' | 'archived'
          review_status?: 'pending' | 'expert_reviewed' | 'pilot_tested'
          created_at?: string
        }
        Update: {
          category?: string
          question_text?: string
          option_a?: string
          option_b?: string
          option_c?: string
          option_d?: string
          correct_option?: 'A' | 'B' | 'C' | 'D'
          instrument_version?: string
          bank_type?: 'formal' | 'practice'
          question_number?: number | null
          skill_tag?: string | null
          difficulty?: string | null
          rationale?: string | null
          status?: 'draft' | 'active' | 'archived'
          review_status?: 'pending' | 'expert_reviewed' | 'pilot_tested'
        }
        Relationships: []
      }
      mcq_responses: {
        Row: {
          id: string
          assessment_id: string
          user_id: string
          question_id: string
          selected_option: 'A' | 'B' | 'C' | 'D'
          is_correct: boolean
          created_at: string
        }
        Insert: {
          id?: string
          assessment_id: string
          user_id: string
          question_id: string
          selected_option: 'A' | 'B' | 'C' | 'D'
          is_correct: boolean
          created_at?: string
        }
        Update: {
          selected_option?: 'A' | 'B' | 'C' | 'D'
          is_correct?: boolean
        }
        Relationships: []
      }
      research_groups: {
        Row: {
          user_id: string
          group_type: 'Group A' | 'Group B'
          subgroup: string | null
          methodology_version: string
          classified_at: string
          created_at: string
        }
        Insert: {
          user_id: string
          group_type: 'Group A' | 'Group B'
          subgroup?: string | null
          methodology_version?: string
          classified_at?: string
          created_at?: string
        }
        Update: { group_type?: 'Group A' | 'Group B'; subgroup?: string | null; methodology_version?: string; classified_at?: string }
        Relationships: []
      }
    }
    Views: {
      mcq_question_options: {
        Row: {
          id: string
          category: string
          question_text: string
          option_a: string
          option_b: string
          option_c: string
          option_d: string
        }
        Relationships: []
      }
    }
    Functions: {
      activate_assessment_instrument: {
        Args: { instrument_version_input: string }
        Returns: undefined
      }
    }
  }
}