
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRight, Clock, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClientFinanceList } from './ClientFinanceList';
import { ClientDocumentsList } from './ClientDocumentsList';

// Ticket with joined service details
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ClientTicket = any;

export const ClientDashboard: React.FC = () => {
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("overview");

    const { data: tickets, isLoading } = useQuery({
        queryKey: ['client-tickets'],
        queryFn: async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            const { data, error } = await supabase
                .from('tickets')
                .select(`
                    *,
                    service:services(name_en, name_ar)
                `)
                .eq('client_id', user.id) // Filter by logged-in client
                .order('updated_at', { ascending: false });

            if (error) throw error;
            return data as ClientTicket[];
        }
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed': return 'bg-green-500';
            case 'processing': return 'bg-blue-500';
            case 'blocked': return 'bg-red-500';
            default: return 'bg-yellow-500';
        }
    };

    if (isLoading) return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-primary"></div></div>;

    const activeTickets = tickets?.filter(t => t.status !== 'completed' && t.status !== 'cancelled') || [];
    const historyTickets = tickets?.filter(t => t.status === 'completed' || t.status === 'cancelled') || [];

    return (
        <div className="container mx-auto py-8 px-4 space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{t('client_dashboard.title')}</h1>
                    <p className="text-muted-foreground">{t('client_dashboard.welcome')}</p>
                </div>
                <Button onClick={() => navigate('/portal')} size="lg" className="shadow-lg hover:shadow-xl transition-all">
                    {t('client_dashboard.new_request')}
                </Button>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="flex w-full overflow-x-auto md:grid md:grid-cols-4 lg:w-[600px] h-auto p-1 bg-gray-100 dark:bg-gray-800 rounded-xl gap-2 md:gap-0">
                    <TabsTrigger value="overview" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm flex-1 min-w-[100px]">{t('client_dashboard.tabs.overview')}</TabsTrigger>
                    <TabsTrigger value="services" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm flex-1 min-w-[100px]">{t('client_dashboard.tabs.services')}</TabsTrigger>
                    <TabsTrigger value="documents" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm flex-1 min-w-[100px]">{t('client_dashboard.tabs.documents')}</TabsTrigger>
                    <TabsTrigger value="finance" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm flex-1 min-w-[100px]">{t('client_dashboard.tabs.finance')}</TabsTrigger>
                </TabsList>

                {/* OVERVIEW TAB */}
                <TabsContent value="overview" className="space-y-6 animate-in fade-in-50 duration-500">
                    {/* Stats Overview */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">{t('client_dashboard.stats.active_requests')}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-bold">{activeTickets.length}</div>
                            </CardContent>
                        </Card>
                        <Card className="border-l-4 border-l-green-500 shadow-sm hover:shadow-md transition-shadow">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">{t('client_dashboard.stats.completed_services')}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-bold">{historyTickets.filter(t => t.status === 'completed').length}</div>
                            </CardContent>
                        </Card>
                        <Card className="border-l-4 border-l-orange-500 shadow-sm hover:shadow-md transition-shadow">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">{t('client_dashboard.stats.pending_actions')}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-bold text-orange-600">
                                    {activeTickets.filter(t => t.status === 'blocked').length}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Recent Active Tickets */}
                    <h2 className="text-xl font-semibold mt-8 mb-4">{t('client_dashboard.recent_activity')}</h2>
                    <div className="space-y-4">
                        {activeTickets.slice(0, 3).map(ticket => (
                            <Card key={ticket.id} className="cursor-pointer hover:border-brand-primary transition-colors group" onClick={() => navigate(`/client/tickets/${ticket.id}`)}>
                                <CardContent className="p-6">
                                    <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                                        <div>
                                            <h3 className="font-semibold text-lg flex items-center gap-2 group-hover:text-brand-primary transition-colors">
                                                {isAr ? ticket.service.name_ar : ticket.service.name_en}
                                                <Badge className={`${getStatusColor(ticket.status)} text-white`}>
                                                    {t(`tickets.status_${ticket.status}`)}
                                                </Badge>
                                            </h3>
                                            <div className="text-sm text-muted-foreground mt-1 flex items-center gap-4">
                                                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {t('client_dashboard.updated')}: {new Date(ticket.updated_at).toLocaleDateString()}</span>
                                                <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> {t('client_dashboard.id')}: {ticket.ticket_number || '---'}</span>
                                            </div>
                                        </div>
                                        <Button variant="ghost" className="hidden md:flex group-hover:translate-x-1 transition-transform">
                                            {t('client_dashboard.details')} <ArrowRight className="ml-2 w-4 h-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                        {activeTickets.length === 0 && (
                            <div className="text-center py-12 bg-white rounded-lg border border-dashed">
                                <p className="text-muted-foreground">{t('client_dashboard.no_active_requests')}</p>
                                <Button variant="link" onClick={() => navigate('/portal')}>{t('client_dashboard.start_new_app')}</Button>
                            </div>
                        )}
                    </div>
                </TabsContent>

                {/* SERVICES TAB */}
                <TabsContent value="services" className="space-y-6 animate-in fade-in-50 duration-500">
                    <div className="grid gap-6">
                        {tickets?.map(ticket => (
                            <Card key={ticket.id} className="cursor-pointer hover:shadow-md transition-all" onClick={() => navigate(`/client/tickets/${ticket.id}`)}>
                                <CardContent className="p-6">
                                    <div className="flex flex-col md:flex-row gap-4 justify-between">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-3">
                                                <Badge variant="outline" className="h-8 w-8 rounded-full p-0 flex items-center justify-center border-2">
                                                    {ticket.status === 'completed' ? '✓' : '•'}
                                                </Badge>
                                                <div>
                                                    <h3 className="font-bold text-lg">{isAr ? ticket.service.name_ar : ticket.service.name_en}</h3>
                                                    <p className="text-sm text-muted-foreground">ID: {ticket.ticket_number || ticket.id.substring(0, 8)}</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            <Badge className={`${getStatusColor(ticket.status)} text-white`}>{t(`tickets.status_${ticket.status}`)}</Badge>
                                            <span className="text-xs text-muted-foreground">{new Date(ticket.created_at).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-4 border-t flex justify-between items-center text-sm text-gray-500">
                                        <span>{t('client_dashboard.current_step')}: {ticket.current_step_index || 0}</span>
                                        <span className="flex items-center gap-1">{t('client_dashboard.view_details')} <ArrowRight className="w-3 h-3" /></span>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </TabsContent>

                {/* DOCUMENTS TAB */}
                <TabsContent value="documents" className="animate-in fade-in-50 duration-500">
                    <ClientDocumentsList />
                </TabsContent>

                {/* FINANCE TAB */}
                <TabsContent value="finance" className="animate-in fade-in-50 duration-500">
                    <ClientFinanceList />
                </TabsContent>
            </Tabs>
        </div>
    );
};
