import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Search, Filter, MessageSquare, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';

export const AdminSupportPage = () => {
    const { toast } = useToast();
    const { t } = useTranslation();
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRequest, setSelectedRequest] = useState<any>(null);
    const [responseMessage, setResponseMessage] = useState('');
    const [isResponding, setIsResponding] = useState(false);

    // Fetch Requests
    const { data: requests, isLoading, refetch } = useQuery({
        queryKey: ['admin-support-requests', statusFilter],
        queryFn: async () => {
            let query = (supabase
                .from('support_requests') as any)
                .select(`
                    *,
                    requester:profiles!requester_id (full_name, branch_id),
                    branch:branches!branch_id (name)
                `)
                .order('created_at', { ascending: false });

            if (statusFilter !== 'all') {
                query = query.eq('status', statusFilter);
            }

            const { data, error } = await query;
            if (error) throw error;
            return data;
        }
    });

    const handleResolve = async (id: string, newStatus: string, newMessage: string) => {
        try {
            const { error } = await (supabase
                .from('support_requests') as any)
                .update({
                    status: newStatus,
                    admin_response: newMessage || undefined
                })
                .eq('id', id);

            if (error) throw error;

            // Notify Employee
            if (selectedRequest?.requester_id) {
                // Determine notification type
                let title = 'Support Request Updated';
                let body = `Your request "${selectedRequest.subject}" has been updated to ${newStatus}.`;

                if (newMessage && newMessage !== selectedRequest.admin_response) {
                    title = 'New Response on Support Request';
                    body = `Admin responded: "${newMessage.substring(0, 50)}${newMessage.length > 50 ? '...' : ''}"`;
                }

                await (supabase.from('notifications') as any).insert({
                    user_id: selectedRequest.requester_id,
                    type: 'info',
                    title: title,
                    message: body,
                    link: '/employee/dashboard'
                });
            }

            toast({ title: t('admin_support.toasts.success'), description: t('admin_support.toasts.updated') });
            setResponseMessage('');
            setSelectedRequest(null);
            refetch();
        } catch (error: any) {
            toast({ title: t('admin_support.toasts.error'), description: error.message, variant: "destructive" });
        }
    };

    const filteredRequests = requests?.filter(r =>
        r.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.requester?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getPriorityColor = (p: string) => {
        switch (p) {
            case 'urgent': return 'text-red-600 bg-red-100 border-red-200';
            case 'high': return 'text-orange-600 bg-orange-100 border-orange-200';
            case 'low': return 'text-blue-600 bg-blue-100 border-blue-200';
            default: return 'text-gray-600 bg-gray-100 border-gray-200';
        }
    };

    if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('admin_support.title')}</h1>
                    <p className="text-muted-foreground">{t('admin_support.desc')}</p>
                </div>
            </div>

            <div className="flex gap-4 items-center">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                    <Input
                        placeholder={t('admin_support.search_placeholder')}
                        className="pl-8"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder={t('admin_support.filter_status')} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t('admin_support.all_status')}</SelectItem>
                        <SelectItem value="open">{t('common.status.open')}</SelectItem>
                        <SelectItem value="in_progress">{t('common.status.in_progress')}</SelectItem>
                        <SelectItem value="resolved">{t('common.status.resolved')}</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="grid gap-4">
                {filteredRequests?.length === 0 && <div className="text-center py-12 text-gray-500">{t('admin_support.no_requests')}</div>}

                {filteredRequests?.map((req: any) => (
                    <Card key={req.id} className={`hover:bg-gray-50 transition-colors cursor-pointer ${req.status === 'open' ? 'border-l-4 border-l-brand-primary' : ''}`} onClick={() => setSelectedRequest(req)}>
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <Badge variant="outline" className={`${getPriorityColor(req.priority)} capitalize`}>
                                        {t(`admin_support.priority.${req.priority}`) || req.priority}
                                    </Badge>
                                    <Badge variant={req.status === 'resolved' ? 'default' : 'secondary'} className="capitalize">
                                        {t(`common.status.${req.status}`) || req.status}
                                    </Badge>
                                </div>
                                <span className="text-xs text-muted-foreground">{format(new Date(req.created_at), 'PP p')}</span>
                            </div>
                            <CardTitle className="text-lg mt-2">{req.subject}</CardTitle>
                            <CardDescription>
                                {t('admin_support.from')} <span className="font-semibold text-gray-900">{req.requester?.full_name}</span>
                                {req.branch?.name && <span> • {req.branch.name}</span>}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-gray-600 line-clamp-2">{req.message}</p>
                            {req.admin_response && (
                                <div className="mt-3 bg-blue-50 p-3 rounded text-sm text-blue-800 flex gap-2 items-start">
                                    <MessageSquare className="h-4 w-4 mt-0.5 shrink-0" />
                                    <div>
                                        <span className="font-bold">{t('admin_support.response_prefix')}</span> {req.admin_response}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Response Dialog */}
            <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>{t('admin_support.request_details')}</DialogTitle>
                        <DialogDescription>
                            {selectedRequest?.requester?.full_name} - {format(new Date(selectedRequest?.created_at || new Date()), 'PP p')}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedRequest && (
                        <div className="space-y-6">
                            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                                <div className="font-semibold text-lg">{selectedRequest.subject}</div>
                                <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedRequest.message}</p>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <label className="text-sm font-medium">{t('admin_support.dialog.status')}:</label>
                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            variant={selectedRequest.status === 'open' ? 'default' : 'outline'}
                                            onClick={() => handleResolve(selectedRequest.id, 'open', "")}
                                            className={selectedRequest.status === 'open' ? 'bg-blue-600' : ''}
                                        >
                                            {t('common.status.open')}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant={selectedRequest.status === 'in_progress' ? 'default' : 'outline'}
                                            onClick={() => handleResolve(selectedRequest.id, 'in_progress', "")}
                                            className={selectedRequest.status === 'in_progress' ? 'bg-orange-500 hover:bg-orange-600' : ''}
                                        >
                                            {t('common.status.in_progress')}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant={selectedRequest.status === 'resolved' ? 'default' : 'outline'}
                                            onClick={() => handleResolve(selectedRequest.id, 'resolved', "")}
                                            className={selectedRequest.status === 'resolved' ? 'bg-green-600 hover:bg-green-700' : ''}
                                        >
                                            {t('common.status.resolved')}
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium">{t('admin_support.dialog.admin_response')}</label>
                                    <Textarea
                                        placeholder={t('admin_support.dialog.admin_response_placeholder')}
                                        value={responseMessage}
                                        onChange={(e) => setResponseMessage(e.target.value)}
                                        rows={4}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSelectedRequest(null)}>{t('admin_support.dialog.close')}</Button>
                        <Button onClick={() => handleResolve(selectedRequest.id, selectedRequest.status === 'open' ? 'in_progress' : selectedRequest.status, responseMessage)}>
                            {t('admin_support.dialog.save_update')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};
