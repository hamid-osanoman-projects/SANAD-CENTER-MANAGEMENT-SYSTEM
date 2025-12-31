import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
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
import { Loader2, CreditCard, Download, Printer } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { InvoiceTemplate, type InvoiceData } from '@/features/finance/InvoiceTemplate';

export const ClientFinanceList: React.FC = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);

    const { data: invoices, isLoading } = useQuery({
        queryKey: ['client-invoices', user?.id],
        queryFn: async () => {
            if (!user) return [];
            const { data, error } = await supabase
                .from('invoices')
                .select(`
                    *,
                    ticket:tickets (
                        services (name_en)
                    ),
                    client:profiles (full_name)
                `)
                .eq('client_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as any[];
        },
        enabled: !!user
    });

    const handlePrint = (invoice: InvoiceData) => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head>
                        <title>Invoice ${invoice.invoice_number || 'DRAFT'}</title>
                        <script src="https://cdn.tailwindcss.com"></script>
                        <style>
                            @media print {
                                body { -webkit-print-color-adjust: exact; }
                            }
                        </style>
                    </head>
                    <body class="bg-white p-8">
                        <div id="root">
                           <div class="max-w-3xl mx-auto font-sans text-gray-900">
                                <div class="flex justify-between items-start border-b pb-8 mb-8">
                                    <div>
                                        <h1 class="text-3xl font-bold uppercase tracking-wide">Invoice</h1>
                                        <div class="mt-2 text-gray-500">
                                            <p class="font-bold text-gray-800">SANAD CENTER</p>
                                            <p>Oman</p>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <h2 class="text-xl font-bold text-gray-800 mb-1">INV-${(invoice.invoice_number || 'DRAFT').toUpperCase()}</h2>
                                        <div class="text-sm text-gray-500">
                                            <div>Date: <span class="text-gray-900 font-medium">${new Date(invoice.created_at).toLocaleDateString()}</span></div>
                                        </div>
                                    </div>
                                </div>
                                <div class="mb-8">
                                    <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Bill To</h3>
                                    <div class="text-lg font-bold">${invoice.client?.full_name || 'Guest'}</div>
                                </div>
                                <table class="w-full text-left border-collapse mb-8">
                                    <thead>
                                        <tr class="border-b-2 border-gray-100">
                                            <th class="py-3 text-sm font-bold text-gray-500 uppercase">Description</th>
                                            <th class="py-3 text-sm font-bold text-gray-500 uppercase text-right">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td class="py-4 font-medium">${invoice.ticket?.services?.name_en || 'Service Charge'}</td>
                                            <td class="py-4 text-right font-bold">${Number(invoice.amount).toFixed(3)} OMR</td>
                                        </tr>
                                    </tbody>
                                </table>
                                <div class="flex justify-end border-t pt-8">
                                    <div class="w-64 space-y-2 text-right">
                                        <div class="flex justify-between text-gray-600">
                                            <span>Subtotal</span>
                                            <span>${Number(invoice.amount).toFixed(3)} OMR</span>
                                        </div>
                                        ${invoice.discount_amount ? `<div class="flex justify-between text-green-600"><span>Discount</span><span>-${Number(invoice.discount_amount).toFixed(3)} OMR</span></div>` : ''}
                                        ${invoice.tax_amount ? `<div class="flex justify-between text-gray-600"><span>Tax</span><span>+${Number(invoice.tax_amount).toFixed(3)} OMR</span></div>` : ''}
                                        <div class="flex justify-between text-xl font-bold text-gray-900 border-t pt-3 mt-3">
                                            <span>Total</span>
                                            <span>${(Number(invoice.amount) + Number(invoice.tax_amount || 0) - Number(invoice.discount_amount || 0)).toFixed(3)} OMR</span>
                                        </div>
                                    </div>
                                </div>
                                ${invoice.notes ? `<div class="mt-12 bg-gray-50 p-4 rounded border border-gray-100"><h4 class="text-xs font-bold text-gray-500 uppercase mb-2">Notes</h4><p class="text-sm text-gray-700 whitespace-pre-wrap">${invoice.notes}</p></div>` : ''}
                                <div class="mt-16 text-center text-sm text-gray-400"><p>Thank you for your business!</p></div>
                           </div>
                        </div>
                        <script>
                            window.onload = () => { setTimeout(() => window.print(), 500); };
                        </script>
                    </body>
                </html>
            `);
            printWindow.document.close();
        }
    };

    if (isLoading) return <div className="text-center p-8"><Loader2 className="animate-spin mx-auto" /></div>;

    if (!invoices || invoices.length === 0) {
        return (
            <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed">
                <p className="text-muted-foreground">{t('client_finance.no_invoices')}</p>
            </div>
        );
    }

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('client_finance.invoice_number')}</TableHead>
                        <TableHead>{t('client_finance.date')}</TableHead>
                        <TableHead>{t('client_finance.amount')}</TableHead>
                        <TableHead>{t('client_finance.status')}</TableHead>
                        <TableHead className="text-right">{t('client_finance.actions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {invoices.map((invoice) => (
                        <TableRow key={invoice.id}>
                            <TableCell className="font-medium">#{invoice.id.substring(0, 8)}</TableCell>
                            <TableCell>{format(new Date(invoice.created_at), 'dd/MM/yyyy')}</TableCell>
                            <TableCell>{Number(invoice.amount).toFixed(3)} OMR</TableCell>
                            <TableCell>
                                <Badge variant={invoice.status === 'paid' ? 'default' : 'destructive'}
                                    className={invoice.status === 'paid' ? 'bg-green-600' : ''}>
                                    {invoice.status === 'paid' ? t('client_finance.status_paid') : t('client_finance.status_unpaid')}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                                {invoice.status === 'unpaid' ? (
                                    <Button size="sm" className="bg-brand-primary">
                                        <CreditCard className="w-4 h-4 mr-2" /> {t('client_finance.pay_now')}
                                    </Button>
                                ) : (
                                    <Button variant="outline" size="sm" onClick={() => setSelectedInvoice(invoice)}>
                                        <Download className="w-4 h-4 mr-2" /> {t('client_finance.receipt')}
                                    </Button>
                                )}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>

            {/* Modal for Viewing/Printing */}
            <Dialog open={!!selectedInvoice} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
                    <DialogHeader>
                        <DialogTitle>{t('client_finance.invoice_details')}</DialogTitle>
                        <DialogDescription>
                            {t('client_finance.view_download')} #{selectedInvoice?.invoice_number}
                        </DialogDescription>
                    </DialogHeader>
                    {selectedInvoice && (
                        <div className="space-y-6">
                            <InvoiceTemplate invoice={selectedInvoice} />
                            <div className="flex justify-end gap-4 print:hidden">
                                <Button variant="outline" onClick={() => setSelectedInvoice(null)}>{t('client_finance.close')}</Button>
                                <Button onClick={() => handlePrint(selectedInvoice)}>
                                    <Printer className="mr-2 h-4 w-4" /> {t('client_finance.print_pdf')}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};
