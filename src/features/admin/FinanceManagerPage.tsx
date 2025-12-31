
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Invoice } from '@/features/finance';
import { InvoiceList } from '@/features/finance';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Receipt, DollarSign, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const FinanceManagerPage: React.FC = () => {

    const { t } = useTranslation();

    // Fetch Finance Stats
    const { data: stats, isLoading } = useQuery({
        queryKey: ['financeStats'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('invoices')
                .select('amount, status');

            if (error) throw error;

            const invoices = data as unknown as Invoice[];

            const totalInvoices = invoices.length;
            const totalRevenue = invoices
                .filter(inv => inv.status === 'paid')
                .reduce((sum, inv) => sum + Number(inv.amount), 0);
            const pendingAmount = invoices
                .filter(inv => inv.status === 'unpaid')
                .reduce((sum, inv) => sum + Number(inv.amount), 0);


            return {
                totalInvoices,
                totalRevenue,
                pendingAmount
            };
        }
    });

    const StatCard = ({ title, value, icon: Icon, colorClass, prefix = '' }: { title: string, value: string | number, icon: any, colorClass: string, prefix?: string }) => (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                    {title}
                </CardTitle>
                <Icon className={`h-4 w-4 ${colorClass}`} />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{isLoading ? "..." : `${prefix}${value}`}</div>
            </CardContent>
        </Card>
    );

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('admin_finance.title')}</h1>
                    <p className="text-muted-foreground">{t('admin_finance.desc')}</p>
                </div>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <StatCard
                    title={t('admin_finance.stats.total_revenue')}
                    value={stats?.totalRevenue.toFixed(3) || '0.000'}
                    prefix="OMR "
                    icon={DollarSign}
                    colorClass="text-green-600"
                />
                <StatCard
                    title={t('admin_finance.stats.pending_payments')}
                    value={stats?.pendingAmount.toFixed(3) || '0.000'}
                    prefix="OMR "
                    icon={Clock}
                    colorClass="text-orange-600"
                />
                <StatCard
                    title={t('admin_finance.stats.total_invoices')}
                    value={stats?.totalInvoices || 0}
                    icon={Receipt}
                    colorClass="text-blue-600"
                />
            </div>

            {/* Main List */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border shadow-sm">
                <h2 className="text-xl font-bold mb-4">{t('admin_finance.all_invoices')}</h2>
                <InvoiceList showTitle={false} />
            </div>
        </div>
    );
};
