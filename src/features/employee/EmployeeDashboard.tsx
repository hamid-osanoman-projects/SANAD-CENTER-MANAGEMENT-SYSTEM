import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, CheckCircle, FileText, ArrowRight, Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/AuthContext';
import { useTranslation } from 'react-i18next';

export const EmployeeDashboard = () => {
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';
    const { profile } = useAuth();

    // Fetch Active Tickets for this employee's branch
    const { data: activeTickets, isLoading } = useQuery({
        queryKey: ['employee-active-tickets', profile?.branch_id],
        queryFn: async () => {
            if (!profile?.branch_id) return [];
            const { data, error } = await supabase
                .from('tickets')
                .select(`
                    *,
                    profiles:client_id (full_name),
                    services:service_id (name_en, name_ar)
                `)
                .eq('branch_id', profile?.branch_id)
                .neq('status', 'completed')
                .neq('status', 'cancelled')
                .order('updated_at', { ascending: false })
                .limit(10);

            if (error) throw error;
            return data as any[];
        },
        enabled: !!profile?.branch_id
    });

    // Fetch Stats
    const { data: stats } = useQuery({
        queryKey: ['employee-stats', profile?.branch_id],
        queryFn: async () => {
            if (!profile?.branch_id) return { pendingCount: 0, processingCount: 0, completedCount: 0 };

            // Count my branch tickets
            // Pending
            const { count: pendingCount } = await supabase
                .from('tickets')
                .select('*', { count: 'exact', head: true })
                .eq('branch_id', profile?.branch_id)
                .eq('status', 'pending');

            // Processing
            const { count: processingCount } = await supabase
                .from('tickets')
                .select('*', { count: 'exact', head: true })
                .eq('branch_id', profile?.branch_id)
                .eq('status', 'processing');

            // Completed
            const { count: completedCount } = await supabase
                .from('tickets')
                .select('*', { count: 'exact', head: true })
                .eq('branch_id', profile?.branch_id)
                .eq('status', 'completed');

            return { pendingCount, processingCount, completedCount };
        },
        enabled: !!profile?.branch_id
    });

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('employees.welcome_back')}, {profile?.full_name ? profile.full_name.split(' ')[0] : 'Employee'}</h1>
                    <p className="text-muted-foreground">{t('employees.branch_status')}</p>
                </div>
                {/* "New Application" button removed as requested */}
            </div>

            {/* Quick Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('employees.stats.processing')}</CardTitle>
                        <Clock className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.processingCount || 0}</div>
                        <p className="text-xs text-muted-foreground">{t('employees.stats.active_services')}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('employees.stats.pending')}</CardTitle>
                        <FileText className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.pendingCount || 0}</div>
                        <p className="text-xs text-muted-foreground">{t('employees.stats.waiting_action')}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('employees.stats.completed')}</CardTitle>
                        <CheckCircle className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats?.completedCount || 0}</div>
                        <p className="text-xs text-muted-foreground">{t('employees.stats.finished_services')}</p>
                    </CardContent>
                </Card>
            </div>

            {/* Active Work List */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold">{t('employees.recent_work')}</h2>
                    <Link to="/employee/works" className="text-sm text-brand-primary hover:underline flex items-center">
                        {t('employees.view_all')} {isAr ? <ArrowRight className="mr-1 h-4 w-4 rotate-180" /> : <ArrowRight className="ml-1 h-4 w-4" />}
                    </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {activeTickets?.map((ticket) => (
                        <Link to={`/employee/works/${ticket.id}`} key={ticket.id}>
                            <Card className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer border-l-4 border-l-brand-primary h-full">
                                <CardHeader className="pb-2">
                                    <div className="flex justify-between items-start">
                                        <Badge variant={ticket.status === 'processing' ? 'default' : 'secondary'}>
                                            {t(`tickets.status_${ticket.status}`) || ticket.status}
                                        </Badge>
                                        <span className="text-xs text-muted-foreground">
                                            {ticket.updated_at ? format(new Date(ticket.updated_at), 'MMM d, h:mm a') : 'N/A'}
                                        </span>
                                    </div>
                                    <CardTitle className="text-lg mt-2">
                                        {isAr ? ticket.services?.name_ar || ticket.services?.name_en : ticket.services?.name_en || t('employees.unknown_service')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="h-6 w-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold">
                                            {ticket.profiles?.full_name ? ticket.profiles.full_name[0] : '?'}
                                        </div>
                                        <span className="text-sm font-medium">{ticket.profiles?.full_name || t('employees.unknown_client')}</span>
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-2">
                                        {t('employees.click_view')}
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                    {activeTickets?.length === 0 && (
                        <div className="col-span-full text-center py-12 text-muted-foreground border rounded-lg border-dashed">
                            <div className="flex flex-col items-center gap-2">
                                <Briefcase className="h-8 w-8 text-gray-300" />
                                <p>{t('employees.no_active_tickets')}</p>
                                <Link to="/employee/create-ticket">
                                    <Button variant="outline" size="sm">{t('employees.start_new')}</Button>
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <SupportRequestList profileId={profile?.id} />
        </div>
    );
};

// Component for displaying Support Requests
const SupportRequestList = ({ profileId }: { profileId: string | undefined }) => {
    const { t } = useTranslation();
    const { data: requests } = useQuery({
        queryKey: ['my-support-requests', profileId],
        queryFn: async () => {
            if (!profileId) return [];
            const { data, error } = await (supabase.from('support_requests') as any)
                .select('*')
                .eq('requester_id', profileId)
                .order('updated_at', { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!profileId
    });

    if (!requests || requests.length === 0) return null;

    return (
        <div className="space-y-4">
            <h2 className="text-xl font-semibold">{t('employees.my_support_requests')}</h2>
            <div className="grid gap-4 md:grid-cols-2">
                {requests.map((req: any) => (
                    <Card key={req.id}>
                        <CardHeader className="pb-2">
                            <div className="flex justify-between">
                                <Badge variant={req.status === 'resolved' ? 'default' : req.status === 'in_progress' ? 'destructive' : 'secondary'}>
                                    {t(`tickets.status_${req.status}`) || req.status}
                                </Badge>
                                <span className="text-xs text-muted-foreground">{format(new Date(req.created_at), 'MMM d, h:mm a')}</span>
                            </div>
                            <CardTitle className="text-base mt-2">{req.subject}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-gray-600 mb-2">{req.message}</p>
                            {req.admin_response && (
                                <div className="bg-blue-50 p-2 rounded text-xs text-blue-800 mt-2">
                                    <span className="font-semibold">Admin:</span> {req.admin_response}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
