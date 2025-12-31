
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Database } from '@/types/supabase';
import { useTranslation } from 'react-i18next';

type Service = Database['public']['Tables']['services']['Row'];

interface ServiceListProps {
    onEdit: (service: Service) => void;
    onDelete: (serviceId: string) => void;
}

export const ServiceList: React.FC<ServiceListProps> = ({ onEdit, onDelete }) => {
    const { t } = useTranslation();
    const { data: services, isLoading, error } = useQuery({
        queryKey: ['services'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('services')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as Service[];
        }
    });

    if (isLoading) return <div>{t('common.loading')}</div>;
    if (error) return <div className="text-red-500">{t('common.error')}</div>;

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('admin_services.table.name')}</TableHead>
                        <TableHead>{t('admin_services.table.price')}</TableHead>
                        <TableHead>{t('admin_services.table.complexity')}</TableHead>
                        <TableHead className="text-right">{t('common.actions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {services?.map((service) => {
                        // Parse json fields securely
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const steps = (service.steps as any[]) || [];
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const docs = (service.required_docs as any[]) || [];

                        return (
                            <TableRow key={service.id}>
                                <TableCell>
                                    <div className="font-medium">{service.name_en}</div>
                                    <div className="text-xs text-muted-foreground">{service.name_ar}</div>
                                </TableCell>
                                <TableCell>{service.price} OMR</TableCell>
                                <TableCell>
                                    <div className="flex gap-2">
                                        <Badge variant="outline">{t('admin_services.table.steps_count', { count: steps.length })}</Badge>
                                        <Badge variant="outline">{t('admin_services.table.docs_count', { count: docs.length })}</Badge>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => onEdit(service)}
                                        >
                                            {t('common.edit')}
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={() => {
                                                if (window.confirm(t('admin_services.table.are_you_sure'))) {
                                                    onDelete(service.id);
                                                }
                                            }}
                                        >
                                            {t('common.delete')}
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                    {services?.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={4} className="text-center py-4 text-gray-500">
                                {t('admin_services.table.no_services')}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
};
