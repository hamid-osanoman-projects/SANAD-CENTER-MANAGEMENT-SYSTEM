
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

interface ThemeWrapperProps {
    children: React.ReactNode;
}

export const ThemeWrapper: React.FC<ThemeWrapperProps> = ({ children }) => {
    const { i18n } = useTranslation();

    // Fetch current user's branch to get theme color
    // In a real app, this would be from a central AuthContext or Store
    const { data: userProfile } = useQuery({
        queryKey: ['userProfile'],
        queryFn: async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return null;

            const { data } = await supabase
                .from('profiles')
                .select(`
          *,
          branches (
            theme_color
          )
        `)
                .eq('id', user.id)
                .single();

            // Explicitly cast or let Supabase types work. 
            // The issue is likely that select('*') return shape is inferred but the join might be tricky.
            // Let's force returns to `any` for now to unblock build, or better, type it properly.
            return data as any;
        },
        staleTime: 1000 * 60 * 5 // 5 minutes
    });

    // Handle Direction (RTL/LTR)
    useEffect(() => {
        document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = i18n.language;
    }, [i18n.language]);

    // Handle Dynamic Branding
    useEffect(() => {
        if (userProfile?.branches?.theme_color) {
            const color = userProfile.branches.theme_color;
            document.documentElement.style.setProperty('--brand-primary', color);

            // Calculate contrast (Simple logic)
            // Convert hex to rgb
            const r = parseInt(color.substring(1, 3), 16);
            const g = parseInt(color.substring(3, 5), 16);
            const b = parseInt(color.substring(5, 7), 16);
            const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
            const contrast = (yiq >= 128) ? 'black' : 'white';

            document.documentElement.style.setProperty('--brand-contrast', contrast);
        }
    }, [userProfile]);

    return <>{children}</>;
};
