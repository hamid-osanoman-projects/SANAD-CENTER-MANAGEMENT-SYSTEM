
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';

// These should be in .env, but for now we'll use placeholders or expect them to be injected
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
