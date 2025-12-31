
import React, { useState } from 'react';
import { CreateBranchForm } from './CreateBranchForm';
import { BranchList } from './BranchList';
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

type Branch = Database['public']['Tables']['branches']['Row'];

export const BranchManagerPage: React.FC = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    const handleEdit = (branch: Branch) => {
        setEditingBranch(branch);
        setIsModalOpen(true);
    };

    const handleDelete = async (branchId: string) => {
        try {
            const { error } = await supabase.from('branches').delete().eq('id', branchId);
            if (error) throw error;

            toast({ title: t('admin_branches.toasts.deleted'), description: t('admin_branches.toasts.deleted_desc') });
            queryClient.invalidateQueries({ queryKey: ['branches'] });
        } catch (error: any) {
            toast({
                title: t('admin_branches.toasts.error_title'),
                description: error.message,
                variant: 'destructive'
            });
        }
    };

    const handleCreateOpen = () => {
        setEditingBranch(null);
        setIsModalOpen(true);
    };

    const handleSuccess = () => {
        setIsModalOpen(false);
        setEditingBranch(null);
    };

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{t('admin_branches.title')}</h2>
                    <p className="text-muted-foreground">
                        {t('admin_branches.desc')}
                    </p>
                </div>

                <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={handleCreateOpen}>
                            <Plus className="mr-2 h-4 w-4" />
                            {t('admin_branches.create_new')}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editingBranch ? t('admin_branches.dialog.edit_title') : t('admin_branches.dialog.create_title')}</DialogTitle>
                            <DialogDescription>
                                {editingBranch
                                    ? t('admin_branches.dialog.edit_desc')
                                    : t('admin_branches.dialog.create_desc')}
                            </DialogDescription>
                        </DialogHeader>
                        <CreateBranchForm
                            initialData={editingBranch}
                            onSuccess={handleSuccess}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="border rounded-lg bg-white dark:bg-gray-900 shadow-sm">
                <BranchList onEdit={handleEdit} onDelete={handleDelete} />
            </div>
        </div>
    );
};
