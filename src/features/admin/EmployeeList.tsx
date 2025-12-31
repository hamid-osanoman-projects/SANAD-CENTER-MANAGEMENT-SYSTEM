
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
import { useTranslation } from 'react-i18next';

interface EmployeeListProps {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onEdit: (employee: any) => void;
    onDelete: (employeeId: string) => void;
}

export const EmployeeList: React.FC<EmployeeListProps> = ({ onEdit, onDelete }) => {
    const { t } = useTranslation();
    const { data: employees, isLoading, error } = useQuery({
        queryKey: ['employees'],
        queryFn: async () => {
            // Fetch profiles with role employee/manager and join branch info
            // Note: Supabase join syntax: select(*, branches(*))
            const { data, error } = await supabase
                .from('profiles')
                .select('*, branches(*)')
                .in('role', ['employee', 'branch_manager'])
                .order('created_at', { ascending: false });

            if (error) throw error;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return data as any[]; // Type assertion for join result
        }
    });

    if (isLoading) return <div>{t('common.loading')}</div>;
    if (error) return <div className="text-red-500">{t('common.error')}</div>;

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>{t('employees.id')}</TableHead>
                        <TableHead>{t('employees.full_name')}</TableHead>
                        <TableHead>{t('employees.role')}</TableHead>
                        <TableHead>{t('employees.branch')}</TableHead>
                        <TableHead className="text-right">{t('common.actions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {employees?.map((emp) => (
                        <TableRow key={emp.id}>
                            <TableCell className="font-mono text-xs">
                                {emp.employee_id_display || '-'}
                            </TableCell>
                            <TableCell className="font-medium">{emp.full_name || 'Unnamed'}</TableCell>
                            <TableCell>
                                <Badge variant={emp.role === 'branch_manager' ? 'default' : 'secondary'}>
                                    {emp.role === 'branch_manager' ? t('branches.manager') : t('nav.employees')}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                {emp.branches ? (
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="w-2 h-2 rounded-full"
                                            style={{ backgroundColor: emp.branches.theme_color }}
                                        />
                                        <span>{emp.branches.name}</span>
                                    </div>
                                ) : (
                                    <span className="text-gray-400">{t('admin_employees.table.unassigned')}</span>
                                )}
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onEdit(emp)}
                                    >
                                        {t('common.edit')}
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                            if (window.confirm(t('admin_employees.table.are_you_sure'))) {
                                                onDelete(emp.id);
                                            }
                                        }}
                                    >
                                        {t('common.delete')}
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                    {employees?.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center py-4 text-gray-500">
                                {t('admin_employees.table.no_employees')}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
};
