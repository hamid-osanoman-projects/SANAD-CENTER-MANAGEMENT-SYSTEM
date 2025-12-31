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
            branches: {
                Row: {
                    id: string
                    name: string
                    code: string
                    theme_color: string
                    location: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    name: string
                    code: string
                    theme_color?: string
                    location?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    name?: string
                    code?: string
                    theme_color?: string
                    location?: string | null
                    created_at?: string
                }
            }
            profiles: {
                Row: {
                    id: string
                    full_name: string | null
                    role: 'super_admin' | 'branch_manager' | 'employee' | 'client'
                    branch_id: string | null
                    employee_id_display: string | null
                    created_at: string
                }
                Insert: {
                    id: string
                    full_name?: string | null
                    role?: 'super_admin' | 'branch_manager' | 'employee' | 'client'
                    branch_id?: string | null
                    employee_id_display?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    full_name?: string | null
                    role?: 'super_admin' | 'branch_manager' | 'employee' | 'client'
                    branch_id?: string | null
                    employee_id_display?: string | null
                    created_at?: string
                }
            }
            services: {
                Row: {
                    id: string
                    name_en: string
                    name_ar: string
                    price: number
                    steps: Json
                    required_docs: Json
                    created_at: string
                }
                Insert: {
                    id?: string
                    name_en: string
                    name_ar: string
                    price?: number
                    steps?: Json
                    required_docs?: Json
                    created_at?: string
                }
                Update: {
                    id?: string
                    name_en?: string
                    name_ar?: string
                    price?: number
                    steps?: Json
                    required_docs?: Json
                    created_at?: string
                }
            }
            ticket_issues: {
                Row: {
                    id: string
                    ticket_id: string
                    issue_text: string
                    reported_by: string
                    is_resolved: boolean
                    created_at: string
                }
                Insert: {
                    id?: string
                    ticket_id: string
                    issue_text: string
                    reported_by: string
                    is_resolved?: boolean
                    created_at?: string
                }
                Update: {
                    id?: string
                    ticket_id?: string
                    issue_text?: string
                    reported_by?: string
                    is_resolved?: boolean
                    created_at?: string
                }
            }
            ticket_attachments: {
                Row: {
                    id: string
                    ticket_id: string
                    file_name: string
                    file_url: string
                    document_type: string
                    uploaded_by: string
                    created_at: string
                }
                Insert: {
                    id?: string
                    ticket_id: string
                    file_name: string
                    file_url: string
                    document_type: string
                    uploaded_by: string
                    created_at?: string
                }
                Update: {
                    id?: string
                    ticket_id?: string
                    file_name?: string
                    file_url?: string
                    document_type?: string
                    uploaded_by?: string
                    created_at?: string
                }
            }
            tickets: {
                Row: {
                    id: string
                    client_id: string
                    branch_id: string
                    service_id: string
                    status: 'pending' | 'processing' | 'blocked' | 'completed' | 'cancelled'
                    current_step_index: number
                    ticket_number: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    client_id: string
                    branch_id: string
                    service_id: string
                    status?: 'pending' | 'processing' | 'blocked' | 'completed' | 'cancelled'
                    current_step_index?: number
                    ticket_number?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    client_id?: string
                    branch_id?: string
                    service_id?: string
                    status?: 'pending' | 'processing' | 'blocked' | 'completed' | 'cancelled'
                    current_step_index?: number
                    ticket_number?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
            invoices: {
                Row: {
                    id: string
                    ticket_id: string | null
                    client_id: string
                    amount: number
                    status: 'unpaid' | 'paid' | 'cancelled'
                    created_at: string
                    due_date: string | null
                }
                Insert: {
                    id?: string
                    ticket_id?: string | null
                    client_id: string
                    amount: number
                    status?: 'unpaid' | 'paid' | 'cancelled'
                    created_at?: string
                    due_date?: string | null
                }
                Update: {
                    id?: string
                    ticket_id?: string | null
                    client_id?: string
                    amount?: number
                    status?: 'unpaid' | 'paid' | 'cancelled'
                    created_at?: string
                    due_date?: string | null
                }
            }
            payments: {
                Row: {
                    id: string
                    invoice_id: string
                    amount: number
                    payment_method: 'cash' | 'card' | 'transfer' | null
                    reference_number: string | null
                    recorded_by: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    invoice_id: string
                    amount: number
                    payment_method?: 'cash' | 'card' | 'transfer' | null
                    reference_number?: string | null
                    recorded_by?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    invoice_id?: string
                    amount?: number
                    payment_method?: 'cash' | 'card' | 'transfer' | null
                    reference_number?: string | null
                    recorded_by?: string | null
                    created_at?: string
                }
            }
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            get_my_role: {
                Args: Record<PropertyKey, never>
                Returns: 'super_admin' | 'branch_manager' | 'employee' | 'client'
            }
        }
        Enums: {
            user_role: 'super_admin' | 'branch_manager' | 'employee' | 'client'
            ticket_status: 'pending' | 'processing' | 'blocked' | 'completed' | 'cancelled'
        }
    }
}
