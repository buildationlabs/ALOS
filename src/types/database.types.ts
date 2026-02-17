export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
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
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "activities_user_id_fkey"
                        columns: ["user_id"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    }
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
                    }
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
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "documents_uploaded_by_fkey"
                        columns: ["uploaded_by"]
                        isOneToOne: false
                        referencedRelation: "users"
                        referencedColumns: ["id"]
                    }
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
                    }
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
                    priority: Database["public"]["Enums"]["recommendation_priority"] | null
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
                    priority?: Database["public"]["Enums"]["recommendation_priority"] | null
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
                    priority?: Database["public"]["Enums"]["recommendation_priority"] | null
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
                        referencedRelation: "cases"
                        referencedColumns: ["id"]
                    }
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
            [_ in never]: never
        }
        Functions: {
            [_ in never]: never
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
