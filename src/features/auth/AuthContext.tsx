import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { AuthContextType, UserProfile } from './types';
import { useToast } from '@/hooks/use-toast';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const { toast } = useToast();

    // 1. Helper to fetch profile with a hard timeout
    const fetchProfileWithTimeout = async (userId: string): Promise<UserProfile | null> => {
        console.log(`[Auth] Attempting to fetch profile for: ${userId}`);

        // Create a promise that rejects after 4 seconds
        const timeoutPromise = new Promise<null>((_, reject) =>
            setTimeout(() => reject(new Error("Profile fetch timed out")), 4000)
        );

        try {
            const fetchPromise = supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .maybeSingle(); // Use maybeSingle to avoid throwing on 0 rows

            const result = await Promise.race([fetchPromise, timeoutPromise]) as any;

            if (result.error) {
                console.error('[Auth] Profile Query Error:', result.error);
                return null;
            }

            if (!result.data) {
                console.warn('[Auth] Profile NOT FOUND in database for user ID:', userId);
                return null;
            }

            console.log('[Auth] Profile data received:', result.data.role);
            return result.data as UserProfile;
        } catch (err) {
            console.error('[Auth] Profile fetch failed or timed out:', err);
            return null;
        }
    };

    // 2. Main Auth Listener (Only handles the USER session)
    useEffect(() => {
        let isMounted = true;
        console.log("[Auth] Starting Auth Listener...");

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!isMounted) return;

            const currentUser = session?.user || null;
            console.log(`[Auth] Event: ${event} | User: ${currentUser?.email || 'None'}`);

            setUser(currentUser);

            // If there's no session, we can stop loading immediately
            if (!currentUser) {
                setProfile(null);
                setIsLoading(false);
            }
        });

        return () => {
            isMounted = false;
            subscription.unsubscribe();
        };
    }, []);

    // 3. Profile Loader (Runs whenever the USER changes)
    useEffect(() => {
        if (!user) return;

        let isMounted = true;

        const loadProfile = async () => {
            setIsLoading(true);
            const data = await fetchProfileWithTimeout(user.id);
            if (isMounted) {
                setProfile(data);
                setIsLoading(false);
                console.log("[Auth] Loading complete.");
            }
        };

        loadProfile();

        return () => { isMounted = false; };
    }, [user?.id]); // Only re-run if the actual user ID changes

    const signOut = async () => {
        await supabase.auth.signOut();
        setUser(null);
        setProfile(null);
    };

    const value: AuthContextType = {
        user,
        profile,
        isLoading,
        isAdmin: profile?.role === 'super_admin' || profile?.role === 'branch_manager',
        isEmployee: profile?.role === 'employee',
        isClient: profile?.role === 'client',
        signOut
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
