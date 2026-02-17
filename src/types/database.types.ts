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
        PostgrestVersion: "14.1"
    }
    public: {
        Tables: {
            activities: {
                Row: {
                    activity_type: Database["public"]["Enums"]["activity_type"] | null
                    case_id: string
                    created_at: string | null
                    description: string
                    id: string
                    user_id: string
                }
                Insert: {
                    activity_type?: Database["public"]["Enums"]["activity_type"] | null
                    case_id: string
                    created_at?: string | null
                    description: string
                    id?: string
                    user_id: string
                }
                Update: {
                    activity_type?: Database["public"]["Enums"]["activity_type"] | null
                    case_id?: string
                    created_at?: string | null
                    description?: string
                    id?: string
                    user_id?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "activities_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "case_billing_summary"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "activities_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "activities_user_id_fkey"
                        columns: ["user_id"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                ]
            }
            audit_log: {
                Row: {
                    action: string
                    created_at: string | null
                    id: string
                    new_data: Json | null
                    old_data: Json | null
                    record_id: string | null
                    table_name: string
                    user_id: string | null
                }
                Insert: {
                    action: string
                    created_at?: string | null
                    id?: string
                    new_data?: Json | null
                    old_data?: Json | null
                    record_id?: string | null
                    table_name: string
                    user_id?: string | null
                }
                Update: {
                    action?: string
                    created_at?: string | null
                    id?: string
                    new_data?: Json | null
                    old_data?: Json | null
                    record_id?: string | null
                    table_name?: string
                    user_id?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "audit_log_user_id_fkey"
                        columns: ["user_id"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                ]
            }
            automation_rules: {
                Row: {
                    action_type: string
                    conditions: Json | null
                    created_at: string | null
                    created_by: string | null
                    description: string | null
                    id: string
                    is_active: boolean | null
                    last_triggered_at: string | null
                    name: string
                    trigger_count: number | null
                    trigger_type: string
                    updated_at: string | null
                }
                Insert: {
                    action_type: string
                    conditions?: Json | null
                    created_at?: string | null
                    created_by?: string | null
                    description?: string | null
                    id?: string
                    is_active?: boolean | null
                    last_triggered_at?: string | null
                    name: string
                    trigger_count?: number | null
                    trigger_type: string
                    updated_at?: string | null
                }
                Update: {
                    action_type?: string
                    conditions?: Json | null
                    created_at?: string | null
                    created_by?: string | null
                    description?: string | null
                    id?: string
                    is_active?: boolean | null
                    last_triggered_at?: string | null
                    name?: string
                    trigger_count?: number | null
                    trigger_type?: string
                    updated_at?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "automation_rules_created_by_fkey"
                        columns: ["created_by"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                ]
            }
            cases: {
                Row: {
                    billing_amount: number | null
                    billing_status: Database["public"]["Enums"]["billing_status"] | null
                    case_type: Database["public"]["Enums"]["case_type"]
                    client_name: string
                    created_at: string | null
                    escalation_level: number | null
                    filing_deadlines: Json | null
                    id: string
                    jurisdiction: string
                    last_activity_at: string | null
                    next_hearing_date: string | null
                    primary_lawyer_id: string
                    risk_score: number | null
                    status: Database["public"]["Enums"]["case_status"] | null
                    supporting_staff: string[] | null
                    updated_at: string | null
                }
                Insert: {
                    billing_amount?: number | null
                    billing_status?: Database["public"]["Enums"]["billing_status"] | null
                    case_type: Database["public"]["Enums"]["case_type"]
                    client_name: string
                    created_at?: string | null
                    escalation_level?: number | null
                    filing_deadlines?: Json | null
                    id?: string
                    jurisdiction: string
                    last_activity_at?: string | null
                    next_hearing_date?: string | null
                    primary_lawyer_id: string
                    risk_score?: number | null
                    status?: Database["public"]["Enums"]["case_status"] | null
                    supporting_staff?: string[] | null
                    updated_at?: string | null
                }
                Update: {
                    billing_amount?: number | null
                    billing_status?: Database["public"]["Enums"]["billing_status"] | null
                    case_type?: Database["public"]["Enums"]["case_type"]
                    client_name?: string
                    created_at?: string | null
                    escalation_level?: number | null
                    filing_deadlines?: Json | null
                    id?: string
                    jurisdiction?: string
                    last_activity_at?: string | null
                    next_hearing_date?: string | null
                    primary_lawyer_id?: string
                    risk_score?: number | null
                    status?: Database["public"]["Enums"]["case_status"] | null
                    supporting_staff?: string[] | null
                    updated_at?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "cases_primary_lawyer_id_fkey"
                        columns: ["primary_lawyer_id"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                ]
            }
            documents: {
                Row: {
                    case_id: string
                    doc_type: string
                    file_name: string
                    file_path: string | null
                    id: string
                    is_required: boolean | null
                    status: Database["public"]["Enums"]["document_status"] | null
                    uploaded_at: string | null
                    uploaded_by: string | null
                }
                Insert: {
                    case_id: string
                    doc_type: string
                    file_name: string
                    file_path?: string | null
                    id?: string
                    is_required?: boolean | null
                    status?: Database["public"]["Enums"]["document_status"] | null
                    uploaded_at?: string | null
                    uploaded_by?: string | null
                }
                Update: {
                    case_id?: string
                    doc_type?: string
                    file_name?: string
                    file_path?: string | null
                    id?: string
                    is_required?: boolean | null
                    status?: Database["public"]["Enums"]["document_status"] | null
                    uploaded_at?: string | null
                    uploaded_by?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "documents_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "case_billing_summary"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "documents_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "documents_uploaded_by_fkey"
                        columns: ["uploaded_by"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                ]
            }
            email_logs: {
                Row: {
                    body: string
                    case_id: string | null
                    created_at: string | null
                    email_type: string
                    error_message: string | null
                    id: string
                    invoice_id: string | null
                    metadata: Json | null
                    recipient_email: string
                    recipient_name: string | null
                    sent_at: string | null
                    status: string
                    subject: string
                }
                Insert: {
                    body: string
                    case_id?: string | null
                    created_at?: string | null
                    email_type?: string
                    error_message?: string | null
                    id?: string
                    invoice_id?: string | null
                    metadata?: Json | null
                    recipient_email: string
                    recipient_name?: string | null
                    sent_at?: string | null
                    status?: string
                    subject: string
                }
                Update: {
                    body?: string
                    case_id?: string | null
                    created_at?: string | null
                    email_type?: string
                    error_message?: string | null
                    id?: string
                    invoice_id?: string | null
                    metadata?: Json | null
                    recipient_email?: string
                    recipient_name?: string | null
                    sent_at?: string | null
                    status?: string
                    subject?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "email_logs_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "case_billing_summary"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "email_logs_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "email_logs_invoice_id_fkey"
                        columns: ["invoice_id"]
                        isOneToOne: false
                        referencedRelation: "invoices"
                        referencedColumns: ["id"]
                    },
                ]
            }
            escalation_notifications: {
                Row: {
                    created_at: string | null
                    escalation_id: string
                    id: string
                    is_read: boolean | null
                    message: string
                    read_at: string | null
                    recipient_id: string
                    severity: string
                }
                Insert: {
                    created_at?: string | null
                    escalation_id: string
                    id?: string
                    is_read?: boolean | null
                    message: string
                    read_at?: string | null
                    recipient_id: string
                    severity?: string
                }
                Update: {
                    created_at?: string | null
                    escalation_id?: string
                    id?: string
                    is_read?: boolean | null
                    message?: string
                    read_at?: string | null
                    recipient_id?: string
                    severity?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "escalation_notifications_escalation_id_fkey"
                        columns: ["escalation_id"]
                        isOneToOne: false
                        referencedRelation: "escalations"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "escalation_notifications_recipient_id_fkey"
                        columns: ["recipient_id"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                ]
            }
            escalations: {
                Row: {
                    case_id: string
                    escalated_from: string | null
                    escalated_to: string
                    id: string
                    reason: string
                    recommendation_id: string | null
                    resolved_at: string | null
                    status: Database["public"]["Enums"]["escalation_status"] | null
                    triggered_at: string | null
                }
                Insert: {
                    case_id: string
                    escalated_from?: string | null
                    escalated_to: string
                    id?: string
                    reason: string
                    recommendation_id?: string | null
                    resolved_at?: string | null
                    status?: Database["public"]["Enums"]["escalation_status"] | null
                    triggered_at?: string | null
                }
                Update: {
                    case_id?: string
                    escalated_from?: string | null
                    escalated_to?: string
                    id?: string
                    reason?: string
                    recommendation_id?: string | null
                    resolved_at?: string | null
                    status?: Database["public"]["Enums"]["escalation_status"] | null
                    triggered_at?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "escalations_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "case_billing_summary"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "escalations_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "escalations_escalated_from_fkey"
                        columns: ["escalated_from"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "escalations_escalated_to_fkey"
                        columns: ["escalated_to"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "escalations_recommendation_id_fkey"
                        columns: ["recommendation_id"]
                        isOneToOne: false
                        referencedRelation: "recommendations"
                        referencedColumns: ["id"]
                    },
                ]
            }
            invoices: {
                Row: {
                    amount: number
                    case_id: string
                    client_name: string
                    created_at: string | null
                    due_date: string | null
                    generated_by: string | null
                    id: string
                    line_items: Json | null
                    notes: string | null
                    paid_at: string | null
                    sent_at: string | null
                    status: string
                    updated_at: string | null
                }
                Insert: {
                    amount?: number
                    case_id: string
                    client_name: string
                    created_at?: string | null
                    due_date?: string | null
                    generated_by?: string | null
                    id?: string
                    line_items?: Json | null
                    notes?: string | null
                    paid_at?: string | null
                    sent_at?: string | null
                    status?: string
                    updated_at?: string | null
                }
                Update: {
                    amount?: number
                    case_id?: string
                    client_name?: string
                    created_at?: string | null
                    due_date?: string | null
                    generated_by?: string | null
                    id?: string
                    line_items?: Json | null
                    notes?: string | null
                    paid_at?: string | null
                    sent_at?: string | null
                    status?: string
                    updated_at?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "invoices_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "case_billing_summary"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "invoices_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                ]
            }
            payment_reminders: {
                Row: {
                    id: string
                    invoice_id: string
                    next_reminder_at: string | null
                    reminder_number: number
                    sent_at: string | null
                    status: string | null
                }
                Insert: {
                    id?: string
                    invoice_id: string
                    next_reminder_at?: string | null
                    reminder_number?: number
                    sent_at?: string | null
                    status?: string | null
                }
                Update: {
                    id?: string
                    invoice_id?: string
                    next_reminder_at?: string | null
                    reminder_number?: number
                    sent_at?: string | null
                    status?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "payment_reminders_invoice_id_fkey"
                        columns: ["invoice_id"]
                        isOneToOne: false
                        referencedRelation: "invoices"
                        referencedColumns: ["id"]
                    },
                ]
            }
            performance_metrics: {
                Row: {
                    activities_logged: number | null
                    avg_response_hours: number | null
                    cases_closed: number | null
                    computed_at: string | null
                    documents_processed: number | null
                    escalation_count: number | null
                    id: string
                    missed_deadlines: number | null
                    period_end: string
                    period_start: string
                    revenue_generated: number | null
                    risk_score_avg: number | null
                    total_cases: number | null
                    user_id: string
                }
                Insert: {
                    activities_logged?: number | null
                    avg_response_hours?: number | null
                    cases_closed?: number | null
                    computed_at?: string | null
                    documents_processed?: number | null
                    escalation_count?: number | null
                    id?: string
                    missed_deadlines?: number | null
                    period_end: string
                    period_start: string
                    revenue_generated?: number | null
                    risk_score_avg?: number | null
                    total_cases?: number | null
                    user_id: string
                }
                Update: {
                    activities_logged?: number | null
                    avg_response_hours?: number | null
                    cases_closed?: number | null
                    computed_at?: string | null
                    documents_processed?: number | null
                    escalation_count?: number | null
                    id?: string
                    missed_deadlines?: number | null
                    period_end?: string
                    period_start?: string
                    revenue_generated?: number | null
                    risk_score_avg?: number | null
                    total_cases?: number | null
                    user_id?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "performance_metrics_user_id_fkey"
                        columns: ["user_id"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                ]
            }
            recommendations: {
                Row: {
                    ai_reasoning: string | null
                    assigned_to: string
                    case_id: string
                    completed_at: string | null
                    created_at: string | null
                    description: string
                    due_at: string | null
                    id: string
                    priority:
                    | Database["public"]["Enums"]["recommendation_priority"]
                    | null
                    status: Database["public"]["Enums"]["recommendation_status"] | null
                }
                Insert: {
                    ai_reasoning?: string | null
                    assigned_to: string
                    case_id: string
                    completed_at?: string | null
                    created_at?: string | null
                    description: string
                    due_at?: string | null
                    id?: string
                    priority?:
                    | Database["public"]["Enums"]["recommendation_priority"]
                    | null
                    status?: Database["public"]["Enums"]["recommendation_status"] | null
                }
                Update: {
                    ai_reasoning?: string | null
                    assigned_to?: string
                    case_id?: string
                    completed_at?: string | null
                    created_at?: string | null
                    description?: string
                    due_at?: string | null
                    id?: string
                    priority?:
                    | Database["public"]["Enums"]["recommendation_priority"]
                    | null
                    status?: Database["public"]["Enums"]["recommendation_status"] | null
                }
                Relationships: [
                    {
                        foreignKeyName: "recommendations_assigned_to_fkey"
                        columns: ["assigned_to"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "recommendations_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "case_billing_summary"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "recommendations_case_id_fkey"
                        columns: ["case_id"]
                        isOneToOne: false
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                ]
            }
            users: {
                Row: {
                    created_at: string | null
                    email: string
                    firm_name: string | null
                    id: string
                    name: string
                    role: Database["public"]["Enums"]["user_role"]
                    trial_expires_at: string | null
                    updated_at: string | null
                }
                Insert: {
                    created_at?: string | null
                    email: string
                    firm_name?: string | null
                    id: string
                    name: string
                    role?: Database["public"]["Enums"]["user_role"]
                    trial_expires_at?: string | null
                    updated_at?: string | null
                }
                Update: {
                    created_at?: string | null
                    email?: string
                    firm_name?: string | null
                    id?: string
                    name?: string
                    role?: Database["public"]["Enums"]["user_role"]
                    trial_expires_at?: string | null
                    updated_at?: string | null
                }
                Relationships: []
            }
        }
        Views: {
            case_billing_summary: {
                Row: {
                    billing_amount: number | null
                    billing_status: Database["public"]["Enums"]["billing_status"] | null
                    case_type: Database["public"]["Enums"]["case_type"] | null
                    client_name: string | null
                    created_at: string | null
                    id: string | null
                    primary_lawyer_name: string | null
                    status: Database["public"]["Enums"]["case_status"] | null
                }
                Relationships: []
            }
        }
        Functions: {
            auto_generate_invoice: { Args: { p_case_id: string }; Returns: string }
            check_escalation_48hr: { Args: never; Returns: Json }
            compute_user_performance: {
                Args: { p_end: string; p_start: string; p_user_id: string }
                Returns: undefined
            }
            recalculate_risk_scores: { Args: never; Returns: Json }
        }
        Enums: {
            activity_type: "note" | "hearing" | "filing" | "call" | "email" | "other"
            billing_status: "paid" | "pending" | "overdue"
            case_status: "active" | "dormant" | "closed"
            case_type: "criminal" | "immigration" | "corporate" | "civil" | "other"
            document_status: "pending" | "uploaded" | "verified"
            escalation_status: "open" | "acknowledged" | "resolved"
            recommendation_priority: "low" | "medium" | "high" | "critical"
            recommendation_status: "pending" | "completed" | "overdue" | "escalated"
            user_role: "managing_partner" | "associate" | "paralegal" | "admin"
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
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    EnumName extends DefaultSchemaEnumNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
    CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
}
    ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
    : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never
