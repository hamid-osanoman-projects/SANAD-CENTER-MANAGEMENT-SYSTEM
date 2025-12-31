import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, User, Building2, Calendar, CheckCircle2, Clock, Ban, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ticket = any;

interface TicketDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket | null;
}

export const TicketDetailsModal: React.FC<TicketDetailsModalProps> = ({ isOpen, onClose, ticket }) => {
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';

    const { data: branchEmployees, isLoading: isLoadingEmployees } = useQuery({
        queryKey: ['branch-employees', ticket?.branch_id],
        queryFn: async () => {
            if (!ticket?.branch_id) return [];
            const { data, error } = await supabase
                .from('profiles')
                .select('full_name') // Only need names
                .eq('branch_id', ticket.branch_id)
                .in('role', ['employee', 'branch_manager']); // Get employees and managers

            if (error) throw error;
            return data;
        },
        enabled: !!ticket?.branch_id && isOpen, // Only fetch when modal is open and branch_id exists
        staleTime: 1000 * 60 * 5, // Cache for 5 mins
    });

    if (!ticket) return null;

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed': return 'bg-green-500 hover:bg-green-600';
            case 'processing': return 'bg-blue-500 hover:bg-blue-600';
            case 'blocked': return 'bg-red-500 hover:bg-red-600';
            default: return 'bg-yellow-500 hover:bg-yellow-600';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
                <DialogHeader className="p-6 pb-2">
                    <div className="flex justify-between items-start">
                        <div>
                            <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                                {isAr ? ticket.service?.name_ar : ticket.service?.name_en}
                            </DialogTitle>
                            <DialogDescription className="text-muted-foreground mt-1">
                                Ticket #{ticket.ticket_number || ticket.id.substring(0, 8)}
                            </DialogDescription>
                        </div>
                        <Badge className={`${getStatusColor(ticket.status)} text-white px-3 py-1`}>
                            {t(`common.status.${ticket.status}`) || ticket.status}
                        </Badge>
                    </div>
                </DialogHeader>

                <div className="flex-1 p-6 pt-2 overflow-y-auto">
                    <div className="space-y-6">
                        {/* Info Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Card className="bg-muted/50 border-none shadow-none">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                        <User className="w-4 h-4" /> {t('global_tickets.table.client')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="font-semibold">{ticket.client?.full_name || 'N/A'}</div>
                                    <div className="text-xs text-muted-foreground mt-1">ID: {ticket.client_id?.substring(0, 8)}...</div>
                                </CardContent>
                            </Card>

                            <Card className="bg-muted/50 border-none shadow-none">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                        <Building2 className="w-4 h-4" /> {t('global_tickets.table.branch')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="font-semibold">{ticket.branch?.name || 'N/A'}</div>
                                    <div className="text-xs text-muted-foreground mt-1">
                                        {t('global_tickets.assigned_employee')}:
                                        <span className="text-blue-600 block mt-1">
                                            {isLoadingEmployees ? (
                                                <span className="flex items-center gap-1 text-xs text-gray-400"><Loader2 className="h-3 w-3 animate-spin" /> Loading...</span>
                                            ) : branchEmployees && branchEmployees.length > 0 ? (
                                                branchEmployees.map(emp => emp.full_name).join(', ')
                                            ) : (
                                                t('global_tickets.shared_team')
                                            )}
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Recent Timeline / Details */}
                        <div className="space-y-2">
                            <h3 className="font-semibold flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-brand-primary" />
                                {t('global_tickets.timeline')}
                            </h3>
                            <div className="bg-card border rounded-lg p-4 space-y-3">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-muted-foreground">{t('global_tickets.created_at')}</span>
                                    <span className="font-mono">{ticket.created_at ? format(new Date(ticket.created_at), 'PPP p') : '-'}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-muted-foreground">{t('global_tickets.updated_at')}</span>
                                    <span className="font-mono">{ticket.updated_at ? format(new Date(ticket.updated_at), 'PPP p') : '-'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Additional Info Placeholder */}
                        <div className="bg-blue-50 text-blue-800 p-4 rounded-lg text-sm border border-blue-100 flex items-start gap-3">
                            <FileText className="w-5 h-5 shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-semibold mb-1">{t('global_tickets.service_details')}</h4>
                                <p>
                                    {t('global_tickets.handler_note')}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter className="p-4 border-t bg-gray-50 dark:bg-gray-900/50">
                    <Button variant="outline" onClick={onClose}>{t('common.close')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
