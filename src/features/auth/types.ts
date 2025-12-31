import type { User } from '@supabase/supabase-js';

// Re-export specific profile type from database types for easier usage
export type UserRole = 'super_admin' | 'branch_manager' | 'employee' | 'client';

export interface UserProfile {
    id: string;
    full_name: string | null;
    role: UserRole;
    branch_id: string | null;
    employee_id_display: string | null;
    created_at: string;
    // Potentially other fields matched from 'profiles' table
}

export interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    isLoading: boolean;
    isAdmin: boolean;
    isEmployee: boolean;
    isClient: boolean;
    signOut: () => Promise<void>;
}
