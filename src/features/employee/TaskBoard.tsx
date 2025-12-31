import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
    Card,
    CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, Clock, Plus } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogDescription,
} from "@/components/ui/dialog";
import { CreateTicketWizard } from './CreateTicketWizard';
import { useTranslation } from 'react-i18next';

// Use same type as dashboard or more specific
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ticket = any;

export const TaskBoard: React.FC = () => {
    const { profile } = useAuth();
    const navigate = useNavigate();
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';

    const { data: tickets, isLoading, refetch } = useQuery({
        queryKey: ['employee-tickets-board'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('tickets')
                .select(`
    *,
    services(name_en, name_ar, steps),
    profiles!client_id(full_name)
        `)
                .eq('branch_id', profile?.branch_id || '')
                .order('updated_at', { ascending: false });

            if (error) throw error;
            return data as Ticket[];
        },
        enabled: !!profile?.branch_id
    });

    if (isLoading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;

    // Rework filters to be distinct
    const newRequests = tickets?.filter(t => t.status === 'pending' && t.current_step_index === 0) || [];
    const inProgress = tickets?.filter(t => (t.status === 'pending' && t.current_step_index > 0) || t.status === 'processing' || t.status === 'in-progress') || [];
    const completed = tickets?.filter(t => t.status === 'completed') || [];

    const TicketCard = ({ item }: { item: Ticket }) => (
        <Card className="hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-brand-primary" onClick={() => navigate(`/employee/works/${item.id}`)}>
            <CardContent className="p-4 space-y-3">
                <div className="flex justify-between items-start">
                    <div>
                        <h4 className="font-bold text-lg text-gray-800 line-clamp-1" title={isAr ? item.services?.name_ar : item.services?.name_en}>
                            {isAr ? item.services?.name_ar || item.services?.name_en : item.services?.name_en}
                        </h4>
                        <p className="text-sm text-gray-500 font-medium">{t('employees.steps.client')}: {item.profiles?.full_name}</p>
                    </div>
                    <Badge variant={item.status === 'completed' ? 'default' : 'secondary'} className={item.status === 'completed' ? 'bg-green-600' : ''}>
                        {t(`tickets.status_${item.status}`) || item.status}
                    </Badge>
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {/* Safe format */}
                        {item.created_at ? formatDistanceToNow(new Date(item.created_at)) : 'N/A'} ago
                    </div>
                </div>

                <div className="pt-2">
                    <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">{t('employees.progress')}</span>
                        <span className="font-semibold text-brand-primary">{t('client_dashboard.current_step')} {item.current_step_index + 1}</span>
                    </div>
                    {/* Tiny Progress Bar */}
                    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-brand-primary transition-all duration-500"
                            style={{
                                width: `${Math.min(((item.current_step_index) / (item.services?.steps?.length || 5)) * 100, 100)}%`
                            }}
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    return (
        <div className="space-y-6 pb-10 h-full flex flex-col">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">{t('employees.daily_works_title')}</h1>
                    <p className="text-muted-foreground">{t('employees.daily_works_desc')}</p>
                </div>

                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                    <DialogTrigger asChild>
                        <Button size="lg" className="bg-brand-primary hover:bg-brand-primary/90 shadow-lg shadow-brand-primary/20">
                            <Plus className="mr-2 h-5 w-5" />
                            {t('employees.new_service')}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden bg-white max-h-[90vh] flex flex-col">
                        <DialogHeader className="px-6 py-4 border-b bg-gray-50/50">
                            <DialogTitle>{t('employees.raise_ticket_title')}</DialogTitle>
                            <DialogDescription className="text-sm text-gray-500">
                                {t('employees.raise_ticket_desc')}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="flex-1 overflow-hidden">
                            <CreateTicketWizard
                                onCancel={() => setIsCreateOpen(false)}
                                onComplete={() => {
                                    setIsCreateOpen(false);
                                    refetch();
                                }}
                            />
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            <Tabs defaultValue="ongoing" className="w-full flex-1 flex flex-col">
                <TabsList className="grid w-full grid-cols-3 lg:w-[400px] bg-gray-100 p-1">
                    <TabsTrigger value="ongoing" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">{t('employees.tabs.ongoing')} ({inProgress.length})</TabsTrigger>
                    <TabsTrigger value="new" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">{t('employees.tabs.new')} ({newRequests.length})</TabsTrigger>
                    <TabsTrigger value="done" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">{t('employees.tabs.completed')} ({completed.length})</TabsTrigger>
                </TabsList>

                <div className="flex-1 mt-6">
                    <TabsContent value="ongoing" className="space-y-4 m-0">
                        {inProgress.length === 0 ? (
                            <div className="text-center py-16 bg-gray-50/50 border-2 border-dashed border-gray-200 rounded-xl">
                                <p className="text-gray-500 font-medium">{t('employees.no_ongoing')}</p>
                                <p className="text-sm text-gray-400">{t('employees.pick_new')}</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {inProgress.map(t => <TicketCard key={t.id} item={t} />)}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="new" className="space-y-4 m-0">
                        {newRequests.length === 0 ? (
                            <div className="text-center py-16 bg-gray-50/50 border-2 border-dashed border-gray-200 rounded-xl">
                                <p className="text-gray-500 font-medium">{t('employees.no_new')}</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {newRequests.map(t => <TicketCard key={t.id} item={t} />)}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="done" className="space-y-4 m-0">
                        {completed.length === 0 && (
                            <div className="text-center py-16 bg-gray-50/50 border-2 border-dashed border-gray-200 rounded-xl">
                                <p className="text-gray-500 font-medium">{t('employees.no_completed')}</p>
                            </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {completed.map(t => <TicketCard key={t.id} item={t} />)}
                        </div>
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    );
};
