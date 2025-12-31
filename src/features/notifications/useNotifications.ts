import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import type { Notification } from './types';

export const useNotifications = () => {
    const { user } = useAuth();
    const queryClient = useQueryClient();

    // Fetch Notifications
    const { data: notifications, isLoading, error } = useQuery({
        queryKey: ['notifications', user?.id],
        queryFn: async () => {
            if (!user) return [];

            const { data, error } = await (supabase
                .from('notifications') as any)
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(20);

            if (error) throw error;
            return data as Notification[];
        },
        enabled: !!user,
        refetchInterval: 30000, // Poll every 30 seconds
    });

    // Mark as Read Mutation
    const markAsReadMutation = useMutation({
        mutationFn: async (notificationId: string) => {
            const { error } = await (supabase
                .from('notifications') as any)
                .update({ is_read: true })
                .eq('id', notificationId);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
        }
    });

    // Delete Notification Mutation
    const deleteNotificationMutation = useMutation({
        mutationFn: async (notificationId: string) => {
            const { error } = await (supabase
                .from('notifications') as any)
                .delete()
                .eq('id', notificationId);

            if (error) throw error;
        },
        onMutate: async (notificationId) => {
            // Cancel any outgoing refetches
            await queryClient.cancelQueries({ queryKey: ['notifications', user?.id] });

            // Snapshot the previous value
            const previousNotifications = queryClient.getQueryData<Notification[]>(['notifications', user?.id]);

            // Optimistically update to the new value
            queryClient.setQueryData<Notification[]>(['notifications', user?.id], (old) => {
                return old ? old.filter((n) => n.id !== notificationId) : [];
            });

            // Return a context object with the snapshotted value
            return { previousNotifications };
        },
        onError: (err, newTodo, context) => {
            queryClient.setQueryData(['notifications', user?.id], context?.previousNotifications);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
        }
    });

    // Send Notification Helper
    const sendNotification = async ({
        userId,
        title,
        message,
        type = 'info',
        link
    }: {
        userId: string;
        title: string;
        message: string;
        type?: 'info' | 'success' | 'warning' | 'error';
        link?: string;
    }) => {
        const { error } = await (supabase
            .from('notifications') as any)
            .insert({
                user_id: userId,
                title,
                message,
                type,
                link
            });

        if (error) console.error('Failed to send notification:', error);
    };

    const unreadCount = notifications?.filter(n => !n.is_read).length || 0;

    return {
        notifications,
        isLoading,
        error,
        unreadCount,
        markAsRead: markAsReadMutation.mutate,
        deleteNotification: deleteNotificationMutation.mutate,
        sendNotification
    };
};
