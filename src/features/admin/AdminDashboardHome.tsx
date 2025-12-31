
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Building2, Ticket, Briefcase, MessageSquare, Clock } from 'lucide-react';
import { InvoiceList } from '@/features/finance';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';

export const AdminDashboardHome: React.FC = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const isAr = i18n.language === 'ar';

    // Fetch Analytics Counts
    const { data: stats, isLoading } = useQuery({
        queryKey: ['adminStats'],
        queryFn: async () => {
            // Parallel fetch for counts
            const [branches, employees, tickets, clients, support] = await Promise.all([
                supabase.from('branches').select('*', { count: 'exact', head: true }),
                supabase.from('profiles').select('*', { count: 'exact', head: true }).in('role', ['employee', 'branch_manager']),
                supabase.from('tickets').select('*', { count: 'exact', head: true }).neq('status', 'completed'), // Active tickets
                supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'client'),
                supabase.from('support_requests').select('*', { count: 'exact', head: true }).eq('status', 'open'),
            ]);

            return {
                branches: branches.count || 0,
                employees: employees.count || 0,
                activeTickets: tickets.count || 0,
                clients: clients.count || 0,
                pendingSupport: support.count || 0
            };
        }
    });

    // Fetch Recent Support Requests
    const { data: recentSupport } = useQuery({
        queryKey: ['recentSupport'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('support_requests')
                .select('*, requester:profiles!requester_id(full_name)')
                .order('created_at', { ascending: false })
                .limit(5);

            if (error) throw error;
            return data;
        }
    });

    const StatCard = ({ title, value, icon: Icon, colorClass, bgClass }: { title: string, value: number, icon: any, colorClass: string, bgClass?: string }) => (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                    {title}
                </CardTitle>
                <div className={`p-2 rounded-full ${bgClass || 'bg-gray-100'} dark:bg-gray-800`}>
                    <Icon className={`h-4 w-4 ${colorClass}`} />
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{isLoading ? "..." : value}</div>
            </CardContent>
        </Card>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">{t('nav.dashboard')}</h1>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title={t('dashboard.total_branches')}
                    value={stats?.branches || 0}
                    icon={Building2}
                    colorClass="text-blue-600"
                    bgClass="bg-blue-50"
                />
                <StatCard
                    title={t('dashboard.total_employees')}
                    value={stats?.employees || 0}
                    icon={Briefcase}
                    colorClass="text-purple-600"
                    bgClass="bg-purple-50"
                />
                <StatCard
                    title={t('dashboard.total_clients')}
                    value={stats?.clients || 0}
                    icon={Users}
                    colorClass="text-green-600"
                    bgClass="bg-green-50"
                />
                <StatCard
                    title={t('dashboard.pending_support')}
                    value={stats?.pendingSupport || 0}
                    icon={MessageSquare}
                    colorClass="text-orange-600"
                    bgClass="bg-orange-50"
                />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-7 shadow-sm">
                    <CardHeader>
                        <CardTitle>{t('dashboard.recent_activity')}</CardTitle>
                        <CardDescription>
                            {t('dashboard.recent_activity_desc')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        <InvoiceList limit={8} showTitle={false} showActions={false} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
