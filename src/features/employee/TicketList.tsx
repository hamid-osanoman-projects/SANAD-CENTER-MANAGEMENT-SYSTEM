
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from '@/components/ui/button';

import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ticket = any;

export const TicketList: React.FC = () => {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';

    const { data: tickets, isLoading, error } = useQuery({
        queryKey: ['employeeTickets'],
        queryFn: async () => {
            // 1. Get current user's branch
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            const { data: profile } = await supabase
                .from('profiles')
                .select('branch_id')
                .eq('id', user.id)
                .single();

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const userProfile = profile as any;

            if (!userProfile?.branch_id) {
                // For prototype, if no branch, fetch ALL tickets (or handle gracefully)
                // throw new Error("No branch assigned");
                return [] as Ticket[];
            }

            // 2. Fetch tickets for that branch
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { data, error } = await supabase
                .from('tickets')
                .select(`
                    *,
                    services ( name_en, name_ar ),
                    profiles!client_id ( full_name, employee_id_display )
                `)
                .eq('branch_id', userProfile.branch_id)
                .order('updated_at', { ascending: false });

            if (error) throw error;
            return data as any as Ticket[];
        }
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100';
            case 'processing': return 'bg-blue-100 text-blue-800 hover:bg-blue-100';
            case 'blocked': return 'bg-red-100 text-red-800 hover:bg-red-100';
            case 'completed': return 'bg-green-100 text-green-800 hover:bg-green-100';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;
    if (error) return <div className="text-red-500">Error: {(error as Error).message}</div>;

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tickets?.map((ticket) => (
                <Card key={ticket.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(`/employee/tickets/${ticket.id}`)}>
                    <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                            <CardTitle className="text-lg">
                                {isAr ? ticket.services?.name_ar || ticket.services?.name_en : ticket.services?.name_en || t('employees.unknown_service')}
                            </CardTitle>
                            <Badge className={getStatusColor(ticket.status)}>
                                {t(`tickets.status_${ticket.status}`) || ticket.status}
                            </Badge>
                        </div>
                        <CardDescription>
                            {t('employees.steps.client')}: {ticket.profiles?.full_name || 'Anonymous'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-sm text-gray-500">
                            {t('employees.created_at')}: {format(new Date(ticket.created_at), 'MMM d, yyyy')}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                            {t('client_dashboard.current_step')}: {ticket.current_step_index || 0}
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button variant="outline" className="w-full">{t('employees.process_ticket')}</Button>
                    </CardFooter>
                </Card>
            ))}

            {tickets?.length === 0 && (
                <div className="col-span-full text-center py-10 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed">
                    {t('employees.no_active_tickets')}
                </div>
            )}
        </div>
    );
};
