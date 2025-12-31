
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
import type { Database } from '@/types/supabase';
import { useTranslation } from 'react-i18next';

type Branch = Database['public']['Tables']['branches']['Row'];


interface BranchListProps {
    onEdit: (branch: Branch) => void;
    onDelete: (branchId: string) => void;
}

export const BranchList: React.FC<BranchListProps> = ({ onEdit, onDelete }) => {
    const { t } = useTranslation();
    const { data: branches, isLoading, error } = useQuery({
        queryKey: ['branches'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('branches')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as Branch[];
        }
    });

    if (isLoading) return <div>{t('common.loading')}</div>;
    if (error) return <div className="text-red-500">{t('common.error')}</div>;

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('admin_branches.table.name')}</TableHead>
                        <TableHead>{t('admin_branches.table.code')}</TableHead>
                        <TableHead>{t('admin_branches.table.color')}</TableHead>
                        <TableHead>{t('admin_branches.table.location')}</TableHead>
                        <TableHead className="text-right">{t('common.actions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {branches?.map((branch) => (
                        <TableRow key={branch.id}>
                            <TableCell className="font-medium">{branch.name}</TableCell>
                            <TableCell>
                                <span className="font-mono bg-gray-100 px-2 py-1 rounded text-xs border">
                                    {branch.code}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <div
                                        className="w-4 h-4 rounded-full border shadow-sm"
                                        style={{ backgroundColor: branch.theme_color }}
                                    />
                                    <span className="text-xs text-gray-500">{branch.theme_color}</span>
                                </div>
                            </TableCell>
                            <TableCell>{branch.location || '-'}</TableCell>
                            <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onEdit(branch)}
                                    >
                                        {t('common.edit')}
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                            if (window.confirm(t('admin_branches.table.are_you_sure'))) {
                                                onDelete(branch.id);
                                            }
                                        }}
                                    >
                                        {t('common.delete')}
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                    {branches?.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={4} className="text-center py-4 text-gray-500">
                                {t('admin_branches.table.no_branches')}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
};

