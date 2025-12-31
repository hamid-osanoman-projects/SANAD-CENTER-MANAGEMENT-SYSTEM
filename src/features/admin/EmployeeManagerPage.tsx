
import React, { useState } from 'react';
import { CreateEmployeeForm } from './CreateEmployeeForm';
import { EmployeeList } from './EmployeeList';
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Employee = any; // Using any for joined profile type

export const EmployeeManagerPage: React.FC = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const handleEdit = (employee: Employee) => {
        setEditingEmployee(employee);
        setIsModalOpen(true);
    };

    const handleDelete = async (employeeId: string) => {
        try {
            // Delete profile? Or just auth? 
            // Cascading delete on auth user usually wipes profile. 
            // But we can't delete auth user easily from client side.
            // We can delete the profile row? 
            // "on delete cascade" is on profile->auth.users(id). 
            // Deleting profile row might not delete auth user.
            // For prototype, we'll delete profile and assume auth is handled or orphaned (fine for MVP).
            const { error } = await supabase.from('profiles').delete().eq('id', employeeId);
            if (error) throw error;

            toast({ title: "Employee Removed", description: "Profile has been deleted." });
            queryClient.invalidateQueries({ queryKey: ['employees'] });
        } catch (error: any) {
            toast({
                title: "Error",
                description: "Failed to remove employee: " + error.message,
                variant: 'destructive'
            });
        }
    };

    const handleCreateOpen = () => {
        setEditingEmployee(null);
        setIsModalOpen(true);
    };

    const handleSuccess = () => {
        setIsModalOpen(false);
        setEditingEmployee(null);
    };

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Employee Management</h2>
                    <p className="text-muted-foreground">
                        Manage staff, assigning them to branches and roles.
                    </p>
                </div>

                <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={handleCreateOpen}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Employee
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
                            <DialogDescription>
                                {editingEmployee
                                    ? 'Update employee details or transfer them to a different branch.'
                                    : 'Create a new employee profile. They will receive their ID auto-generated.'}
                            </DialogDescription>
                        </DialogHeader>
                        <CreateEmployeeForm
                            initialData={editingEmployee}
                            onSuccess={handleSuccess}
                        />
                    </DialogContent>
                </Dialog>
            </div>

            <div className="border rounded-lg bg-white dark:bg-gray-900 shadow-sm">
                <EmployeeList onEdit={handleEdit} onDelete={handleDelete} />
            </div>
        </div>
    );
};
