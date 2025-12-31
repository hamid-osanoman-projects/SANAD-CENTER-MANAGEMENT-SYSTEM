import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, DollarSign, FileText, Printer, Eye, Download, CheckCircle, FileStack } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { InvoiceTemplate, type InvoiceData } from '@/features/finance/InvoiceTemplate';
import { useTranslation } from 'react-i18next';



export const FinancePage: React.FC = () => {
    const { profile } = useAuth();
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';
    const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);

    const { data: invoices, isLoading } = useQuery({
        queryKey: ['employee-finance', profile?.branch_id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('invoices')
                .select(`
                    *,
                    ticket:tickets (
                        services (name_en, name_ar)
                    ),
                    client:profiles (full_name)
                `)
                .eq('branch_id', profile?.branch_id || '')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as any[];
        },
        enabled: !!profile?.branch_id
    });

    // Print Handler
    const handlePrint = (invoice: InvoiceData) => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head>
                        <title>${t('finance.invoice')} ${invoice.invoice_number || 'DRAFT'}</title>
                        <script src="https://cdn.tailwindcss.com"></script>
                        <style>
                            @media print {
                                body { -webkit-print-color-adjust: exact; }
                            }
                        </style>
                    </head>
                    <body class="bg-white p-8" dir="${isAr ? 'rtl' : 'ltr'}">
                        <div id="root">
                           <div class="max-w-3xl mx-auto font-sans text-gray-900">
                                <div class="flex justify-between items-start border-b pb-8 mb-8">
                                    <div>
                                        <h1 class="text-3xl font-bold uppercase tracking-wide">${t('finance.invoice')}</h1>
                                        <div class="mt-2 text-gray-500">
                                            <p class="font-bold text-gray-800">SANAD CENTER</p>
                                            <p>Oman</p>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <h2 class="text-xl font-bold text-gray-800 mb-1">INV-${(invoice.invoice_number || 'DRAFT').toUpperCase()}</h2>
                                        <div class="text-sm text-gray-500">
                                            <div>${t('client_finance.date')}: <span class="text-gray-900 font-medium">${new Date(invoice.created_at).toLocaleDateString()}</span></div>
                                        </div>
                                    </div>
                                </div>
                                <div class="mb-8">
                                    <h3 class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">${t('finance.bill_to')}</h3>
                                    <div class="text-lg font-bold">${invoice.client?.full_name || 'Guest'}</div>
                                </div>
                                <table class="w-full text-left border-collapse mb-8">
                                    <thead>
                                        <tr class="border-b-2 border-gray-100">
                                            <th class="py-3 text-sm font-bold text-gray-500 uppercase">${t('finance.description')}</th>
                                            <th class="py-3 text-sm font-bold text-gray-500 uppercase text-right">${t('finance.amount')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td class="py-4 font-medium">${isAr ? invoice.ticket?.services?.name_ar : invoice.ticket?.services?.name_en || 'Service Charge'}</td>
                                            <td class="py-4 text-right font-bold">${Number(invoice.amount).toFixed(3)} OMR</td>
                                        </tr>
                                    </tbody>
                                </table>
                                <div class="flex justify-end border-t pt-8">
                                    <div class="w-64 space-y-2 text-right">
                                        <div class="flex justify-between text-gray-600">
                                            <span>${t('finance.subtotal')}</span>
                                            <span>${Number(invoice.amount).toFixed(3)} OMR</span>
                                        </div>
                                        ${invoice.discount_amount ? `<div class="flex justify-between text-green-600"><span>${t('finance.discount')}</span><span>-${Number(invoice.discount_amount).toFixed(3)} OMR</span></div>` : ''}
                                        ${invoice.tax_amount ? `<div class="flex justify-between text-gray-600"><span>${t('finance.tax')}</span><span>+${Number(invoice.tax_amount).toFixed(3)} OMR</span></div>` : ''}
                                        <div class="flex justify-between text-xl font-bold text-gray-900 border-t pt-3 mt-3">
                                            <span>${t('finance.total')}</span>
                                            <span>${(Number(invoice.amount) + Number(invoice.tax_amount || 0) - Number(invoice.discount_amount || 0)).toFixed(3)} OMR</span>
                                        </div>
                                    </div>
                                </div>
                                ${invoice.notes ? `<div class="mt-12 bg-gray-50 p-4 rounded border border-gray-100"><h4 class="text-xs font-bold text-gray-500 uppercase mb-2">${t('finance.notes')}</h4><p class="text-sm text-gray-700 whitespace-pre-wrap">${invoice.notes}</p></div>` : ''}
                                <div class="mt-16 text-center text-sm text-gray-400"><p>${t('finance.thank_you')}</p></div>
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

    if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

    const totalRevenue = invoices?.filter(i => i.status === 'paid').reduce((sum, i) => sum + (Number(i.amount) + Number(i.tax_amount || 0) - Number(i.discount_amount || 0)), 0) || 0;
    const pendingAmount = invoices?.filter(i => i.status === 'unpaid').reduce((sum, i) => sum + (Number(i.amount) + Number(i.tax_amount || 0) - Number(i.discount_amount || 0)), 0) || 0;
    const completedCount = invoices?.filter(i => i.status === 'paid').length || 0;
    const totalInvoices = invoices?.length || 0;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('finance.title')}</h1>
                    <p className="text-muted-foreground">{t('finance.desc')}</p>
                </div>
            </div>

            {/* Modal for Viewing/Printing */}
            <Dialog open={!!selectedInvoice} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
                    <DialogHeader>
                        <DialogTitle>{t('finance.invoice_details')}</DialogTitle>
                        <DialogDescription>
                            {t('finance.view_download')} #{selectedInvoice?.invoice_number}.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedInvoice && (
                        <div className="space-y-6">
                            <InvoiceTemplate invoice={selectedInvoice} />
                            <div className="flex justify-end gap-4 print:hidden">
                                <Button variant="outline" onClick={() => setSelectedInvoice(null)}>{t('finance.close')}</Button>
                                <Button onClick={() => handlePrint(selectedInvoice)}>
                                    <Printer className="mr-2 h-4 w-4" /> {t('finance.print_download')}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('finance.total_revenue')}</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalRevenue.toFixed(3)} OMR</div>
                        <p className="text-xs text-muted-foreground">{t('finance.completed_works')}: {completedCount}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('finance.pending_payments')}</CardTitle>
                        <ClockIcon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">{pendingAmount.toFixed(3)} OMR</div>
                        <p className="text-xs text-muted-foreground">{t('client_finance.status_unpaid')}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('finance.completed_works')}</CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{completedCount}</div>
                        <p className="text-xs text-muted-foreground">{t('client_finance.status_paid')}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('finance.total_invoices')}</CardTitle>
                        <FileStack className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalInvoices}</div>
                        <p className="text-xs text-muted-foreground">{t('finance.invoice')}</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('finance.recent_transactions')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {(!invoices || invoices.length === 0) && <div className="text-center py-6 text-gray-500">{t('common.no_data')}</div>}
                        {invoices?.map((inv: any) => (
                            <div key={inv.id} className="flex items-center justify-between p-4 border rounded-lg bg-white shadow-sm hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-4 cursor-pointer" onClick={() => setSelectedInvoice(inv)}>
                                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-900 group-hover:text-brand-primary">INV-{inv.invoice_number}</p>
                                        <p className="text-sm text-gray-500">{inv.client?.full_name} • {isAr ? inv.ticket?.services?.name_ar : inv.ticket?.services?.name_en}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6">
                                    <div className="text-right">
                                        <p className="font-bold">
                                            {(Number(inv.amount) + Number(inv.tax_amount || 0) - Number(inv.discount_amount || 0)).toFixed(3)} OMR
                                        </p>
                                        <Badge variant={inv.status === 'paid' ? 'default' : inv.status === 'cancelled' ? 'destructive' : 'secondary'}
                                            className={inv.status === 'paid' ? 'bg-green-600' : ''}>
                                            {t(`common.status.${inv.status}`)}
                                        </Badge>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="ghost" size="icon" title={t('finance.view_download')} onClick={() => setSelectedInvoice(inv)}>
                                            <Eye className="h-4 w-4 text-gray-600" />
                                        </Button>
                                        <Button variant="ghost" size="icon" title={t('finance.print_download')} onClick={() => handlePrint(inv)}>
                                            <Download className="h-4 w-4 text-gray-600" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

function ClockIcon(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    )
}
