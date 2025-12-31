import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Invoice } from './types';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, CreditCard, Eye, Download } from 'lucide-react';
import { PaymentModal } from './PaymentModal';
import { InvoiceDetailsModal } from './InvoiceDetailsModal';
import { format } from 'date-fns';
import { generateInvoicePDF } from '@/utils/pdfGenerator';

interface InvoiceListProps {
    limit?: number;
    showTitle?: boolean;
    showActions?: boolean;
}

export const InvoiceList: React.FC<InvoiceListProps> = ({ limit, showTitle = true, showActions = true }) => {
    console.log('InvoiceList Rendered - v3');
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
    const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);

    const { data: invoices, isLoading, refetch, error } = useQuery({
        queryKey: ['invoices', limit],
        queryFn: async () => {
            // 1. Fetch Invoices raw
            const { data: invoicesData, error: invoicesError } = await supabase
                .from('invoices')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(limit || 100); // Apply limit here directly

            if (invoicesError) throw invoicesError;
            if (!invoicesData) return [];

            const rawInvoices = invoicesData as any[];

            // 2. Extract IDs for fetching related data
            const clientIds = [...new Set(rawInvoices.map(i => i.client_id).filter(Boolean))];
            const ticketIds = [...new Set(rawInvoices.map(i => i.ticket_id).filter(Boolean))];

            // 3. Fetch related data in parallel
            const [profilesResponse, ticketsResponse] = await Promise.all([
                clientIds.length > 0 ? supabase.from('profiles').select('id, full_name').in('id', clientIds) : { data: [], error: null },
                ticketIds.length > 0 ? supabase.from('tickets').select('id, service_id, services(name_en, name_ar)').in('id', ticketIds) : { data: [], error: null }
            ]);

            if (profilesResponse.error) console.error('Error fetching profiles', profilesResponse.error);
            if (ticketsResponse.error) console.error('Error fetching tickets', ticketsResponse.error);

            const profilesMap = new Map((profilesResponse.data as any[])?.map(p => [p.id, p]) || []);
            const ticketsMap = new Map((ticketsResponse.data as any[])?.map(t => [t.id, t]) || []);

            // 4. Manual Join
            const joinedInvoices = rawInvoices.map(invoice => {
                const profile = profilesMap.get(invoice.client_id);
                const ticket = ticketsMap.get(invoice.ticket_id);

                // Map ticket service structure to match expected Invoice type nested structure
                const mappedTicket = ticket ? {
                    ...ticket,
                    ticket_number: ticket.ticket_number || ticket.id.slice(0, 8), // Fallback to ID slice
                    service: ticket.services // 'services' comes from the join, rename to 'service'
                } : undefined;

                return {
                    ...invoice,
                    profiles: profile,
                    tickets: mappedTicket
                };
            });

            return joinedInvoices as unknown as Invoice[];
        }
    });

    if (isLoading) return <div className="text-center p-4"><Loader2 className="animate-spin mx-auto" /></div>;
    // Keep error display for debugging if needed, or revert to cleaner UI. Leaving it for safety.
    if (error) return <div className="p-4 text-red-600 bg-red-50 border border-red-200 rounded">Error loading invoices: <pre className="mt-2 text-xs">{JSON.stringify(error, null, 2)}</pre></div>;

    return (
        <div className="space-y-4">
            {showTitle && <h2 className="text-xl font-bold">Invoices & Payments</h2>}

            <div className="border rounded-lg overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Client</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Status</TableHead>
                            {showActions && <TableHead className="text-right">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {invoices?.map((invoice) => (
                            <TableRow key={invoice.id}>
                                <TableCell>{format(new Date(invoice.created_at), 'dd/MM/yyyy')}</TableCell>
                                <TableCell>{invoice.profiles?.full_name || 'Unknown'}</TableCell>
                                <TableCell className="font-medium">{invoice.amount.toFixed(3)} OMR</TableCell>
                                <TableCell>
                                    <Badge variant={invoice.status === 'paid' ? 'default' : 'destructive'} className={invoice.status === 'paid' ? 'bg-green-600' : ''}>
                                        {invoice.status.toUpperCase()}
                                    </Badge>
                                </TableCell>
                                {showActions && (
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => setViewInvoice(invoice)}
                                                title="View Details"
                                            >
                                                <Eye className="w-4 h-4 text-blue-600" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => generateInvoicePDF(invoice)}
                                                title="Download PDF"
                                            >
                                                <Download className="w-4 h-4 text-gray-600" />
                                            </Button>

                                            {invoice.status === 'unpaid' && (
                                                <Button
                                                    size="sm"
                                                    onClick={() => setSelectedInvoice(invoice)}
                                                    className="h-8 gap-1 ml-2"
                                                >
                                                    <CreditCard className="w-3 h-3" /> Pay
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                )}
                            </TableRow>
                        ))}
                        {(!invoices || invoices.length === 0) && (
                            <TableRow>
                                <TableCell colSpan={showActions ? 5 : 4} className="text-center text-muted-foreground p-8">No invoices found.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <InvoiceDetailsModal
                isOpen={!!viewInvoice}
                onClose={() => setViewInvoice(null)}
                invoice={viewInvoice}
            />

            {selectedInvoice && (
                <PaymentModal
                    invoice={selectedInvoice}
                    isOpen={!!selectedInvoice}
                    onClose={() => setSelectedInvoice(null)}
                    onSuccess={() => {
                        refetch();
                        setSelectedInvoice(null);
                    }}
                />
            )}
        </div>
    );
};
