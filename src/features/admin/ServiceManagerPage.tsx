
import React, { useState } from 'react';
import { CreateServiceForm } from './CreateServiceForm';
import { ServiceList } from './ServiceList';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Database } from '@/types/supabase';
import { useTranslation } from 'react-i18next';

type Service = Database['public']['Tables']['services']['Row'];

export const ServiceManagerPage: React.FC = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    const handleEdit = (service: Service) => {
        setEditingService(service);
        setIsModalOpen(true);
    };

    const handleDelete = async (serviceId: string) => {
        try {
            const { error } = await supabase.from('services').delete().eq('id', serviceId);
            if (error) throw error;

            toast({ title: t('admin_services.toasts.deleted'), description: t('admin_services.toasts.deleted_desc') });
            queryClient.invalidateQueries({ queryKey: ['services'] });
        } catch (error: any) {
            toast({
                title: t('admin_services.toasts.error_title'),
                description: t('admin_services.toasts.failed_delete') + ": " + error.message,
                variant: 'destructive'
            });
        }
    };

    const handleCreateOpen = () => {
        setEditingService(null);
        setIsModalOpen(true);
    };

    const handleSuccess = () => {
        setIsModalOpen(false);
        setEditingService(null);
    };

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{t('admin_services.title')}</h2>
                    <p className="text-muted-foreground">
                        {t('admin_services.desc')}
                    </p>
                </div>

                <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={handleCreateOpen}>
                            <Plus className="mr-2 h-4 w-4" />
                            {t('admin_services.create_new')}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editingService ? t('admin_services.dialog.edit_title') : t('admin_services.dialog.create_title')}</DialogTitle>
                            <DialogDescription>
                                {editingService
                                    ? t('admin_services.dialog.edit_desc')
                                    : t('admin_services.dialog.create_desc')}
                            </DialogDescription>
                        </DialogHeader>
                        <CreateServiceForm
                            initialData={editingService}
                            onSuccess={handleSuccess}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="border rounded-lg bg-white dark:bg-gray-900 shadow-sm">
                <ServiceList onEdit={handleEdit} onDelete={handleDelete} />
            </div>
        </div>
    );
};
