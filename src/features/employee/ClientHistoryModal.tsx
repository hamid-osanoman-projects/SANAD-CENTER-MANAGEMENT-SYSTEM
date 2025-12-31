import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileText, DollarSign, Briefcase, Calendar, Download, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

interface ClientHistoryModalProps {
    client: any;
    isOpen: boolean;
    onClose: () => void;
}

export const ClientHistoryModal: React.FC<ClientHistoryModalProps> = ({ client, isOpen, onClose }) => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState("overview");

    // Fetch Tickets (Services)
    const { data: tickets, isLoading: loadingTickets } = useQuery({
        queryKey: ['client-tickets', client?.id],
        queryFn: async () => {
            if (!client?.id) return [];
            const { data, error } = await supabase
                .from('tickets')
                .select(`
                    *,
                    services (name_en, price),
                    branch:branches (name)
                `)
                .eq('client_id', client.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!client?.id && isOpen
    });

    // Fetch Invoices (Payments)
    const { data: invoices, isLoading: loadingInvoices } = useQuery({
        queryKey: ['client-invoices', client?.id],
        queryFn: async () => {
            if (!client?.id) return [];
            // Assuming invoices table has client_id
            const { data, error } = await supabase
                .from('invoices')
                .select('*')
                .eq('client_id', client.id)
                .order('created_at', { ascending: false });

            if (error) {
                console.warn("Could not fetch invoices, table might be different or RLS issue", error);
                return [];
            }
            return data;
        },
        enabled: !!client?.id && isOpen
    });

    // Fetch Documents (Attachments across all tickets)
    const { data: documents, isLoading: loadingDocs } = useQuery({
        queryKey: ['client-documents', client?.id],
        queryFn: async () => {
            if (!client?.id) return [];
            // Join with tickets to filter by client_id
            // Note: Supabase join syntax for deep filtering might be complex, 
            // easier to fetch tickets first then fetch attachments OR use efficient join if FK exists.
            // Assuming ticket_attachments -> ticket_id.

            const { data, error } = await supabase
                .from('ticket_attachments')
                .select(`
                    *,
                    ticket:tickets!inner(client_id, services(name_en))
                `)
                .eq('ticket.client_id', client.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!client?.id && isOpen
    });

    const totalSpent = invoices?.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0) || 0;
    const activeServices = tickets?.filter(t => t.status !== 'completed' && t.status !== 'cancelled').length || 0;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-2xl flex items-center gap-2">
                        <div className="h-10 w-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary text-xl font-bold">
                            {client?.full_name?.charAt(0).toUpperCase()}
                        </div>
                        {client?.full_name}
                    </DialogTitle>
                    <DialogDescription>
                        {t('admin_clients.modal.title')}
                    </DialogDescription>
                </DialogHeader>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mt-4">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="overview">{t('admin_clients.modal.tabs.overview')}</TabsTrigger>
                        <TabsTrigger value="services">{t('admin_clients.modal.tabs.services')} ({tickets?.length || 0})</TabsTrigger>
                        <TabsTrigger value="documents">{t('admin_clients.modal.tabs.documents')} ({documents?.length || 0})</TabsTrigger>
                        <TabsTrigger value="finance">{t('admin_clients.modal.tabs.finance')} ({invoices?.length || 0})</TabsTrigger>
                    </TabsList>

                    {/* OVERVIEW TAB */}
                    <TabsContent value="overview" className="space-y-4 py-4">
                        <div className="grid gap-4 md:grid-cols-3">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">{t('admin_clients.modal.stats.total_spent')}</CardTitle>
                                    <DollarSign className="h-4 w-4 text-green-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">OMR {totalSpent.toFixed(3)}</div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">{t('admin_clients.modal.stats.total_services')}</CardTitle>
                                    <Briefcase className="h-4 w-4 text-blue-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{tickets?.length || 0}</div>
                                    <p className="text-xs text-muted-foreground">{activeServices} {t('admin_clients.modal.stats.active')}</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">{t('admin_clients.modal.stats.joined_date')}</CardTitle>
                                    <Calendar className="h-4 w-4 text-gray-500" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">
                                        {client?.created_at ? format(new Date(client.created_at), 'MMM yyyy') : 'N/A'}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {client?.created_at ? format(new Date(client.created_at), 'PP') : ''}
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">{t('admin_clients.modal.contact.title')}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="flex justify-between border-b pb-2">
                                        <span className="text-muted-foreground">{t('admin_clients.modal.contact.email')}</span>
                                        <span className="font-medium">{client?.email || t('admin_clients.table.email_hidden')}</span>
                                    </div>
                                    <div className="flex justify-between border-b pb-2">
                                        <span className="text-muted-foreground">{t('admin_clients.modal.contact.phone')}</span>
                                        <span className="font-medium">{client?.phone || '--'}</span>
                                    </div>
                                    <div className="flex justify-between border-b pb-2">
                                        <span className="text-muted-foreground">{t('admin_clients.modal.contact.branch')}</span>
                                        <span className="font-medium">{tickets?.[0]?.branch?.name || 'N/A'}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* SERVICES TAB */}
                    <TabsContent value="services" className="space-y-4 py-4">
                        {loadingTickets ? (
                            <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                        ) : tickets?.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground">{t('admin_clients.modal.empty.services')}</div>
                        ) : (
                            <div className="space-y-3">
                                {tickets?.map((ticket: any) => (
                                    <div key={ticket.id} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors">
                                        <div className="flex gap-4 items-start">
                                            <div className="mt-1 bg-blue-100 p-2 rounded-full text-blue-600">
                                                <Briefcase className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <h4 className="font-semibold">{ticket.services?.name_en}</h4>
                                                <p className="text-sm text-muted-foreground">
                                                    {format(new Date(ticket.created_at), 'PPP')} • {ticket.branch?.name}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-1">
                                            <Badge variant={ticket.status === 'completed' ? 'default' : 'secondary'}>
                                                {t(`tickets.status_${ticket.status}`) || ticket.status}
                                            </Badge>
                                            {ticket.services?.price && (
                                                <span className="text-sm font-medium">OMR {ticket.services.price}</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </TabsContent>

                    {/* DOCUMENTS TAB */}
                    <TabsContent value="documents" className="space-y-4 py-4">
                        {loadingDocs ? (
                            <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                        ) : documents?.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground">{t('admin_clients.modal.empty.documents')}</div>
                        ) : (
                            <div className="grid gap-3 md:grid-cols-2">
                                {documents?.map((doc: any) => (
                                    <div key={doc.id} className="flex items-center p-3 border rounded-lg gap-3">
                                        <div className="bg-orange-100 p-2 rounded text-orange-600">
                                            <FileText className="h-5 w-5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium truncate">{doc.file_name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {format(new Date(doc.created_at), 'PP')} • {doc.ticket?.services?.name_en}
                                            </p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={async () => {
                                                try {
                                                    const { data, error } = await supabase
                                                        .storage
                                                        .from('ticket-documents') // Verify bucket name
                                                        .createSignedUrl(doc.file_path, 3600); // 1 hour expiry

                                                    if (error) throw error;
                                                    if (data?.signedUrl) {
                                                        window.open(data.signedUrl, '_blank');
                                                    }
                                                } catch (err) {
                                                    console.error('Error viewing document:', err);
                                                    alert('Could not view document. Please try again.');
                                                }
                                            }}
                                        >
                                            <ExternalLink className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </TabsContent>

                    {/* FINANCE TAB */}
                    <TabsContent value="finance" className="space-y-4 py-4">
                        {loadingInvoices ? (
                            <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                        ) : invoices?.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground">{t('admin_clients.modal.empty.finance')}</div>
                        ) : (
                            <div className="space-y-3">
                                {invoices?.map((inv: any) => (
                                    <div key={inv.id} className="flex items-center justify-between p-4 border rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-full ${inv.status === 'paid' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                                                <DollarSign className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="font-medium">Invoice #{inv.id.substring(0, 8)}</p>
                                                <p className="text-xs text-muted-foreground">{format(new Date(inv.created_at), 'PPP')}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold">OMR {Number(inv.amount).toFixed(3)}</p>
                                            <Badge variant={inv.status === 'paid' ? 'default' : 'destructive'} className="mt-1">
                                                {inv.status}
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </TabsContent>

                </Tabs>
            </DialogContent>
        </Dialog>
    );
};
