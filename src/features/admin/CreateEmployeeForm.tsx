
import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from '@/components/ui/form';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNextEmployeeId } from './useNextEmployeeId';
import type { Database } from '@/types/supabase';
import { useTranslation } from 'react-i18next';

type Branch = Database['public']['Tables']['branches']['Row'];

const formSchema = z.object({
    full_name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email(),
    password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal('')),
    branch_id: z.string().min(1, "Please select a branch"),
    employee_id: z.string().optional(), // Auto-generated
});

interface CreateEmployeeFormProps {
    initialData?: any | null; // Using any for joined profile type for now
    onSuccess?: () => void;
}

export const CreateEmployeeForm: React.FC<CreateEmployeeFormProps> = ({ initialData, onSuccess }) => {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    // Fetch branches for the select dropdown
    const { data: branches } = useQuery({
        queryKey: ['branches'],
        queryFn: async () => {
            const { data, error } = await supabase.from('branches').select('*');
            if (error) throw error;
            return data as Branch[];
        }
    });

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            full_name: "",
            email: "",
            password: "",
            branch_id: "",
            employee_id: "",
        }
    });

    useEffect(() => {
        if (initialData) {
            form.reset({
                full_name: initialData.full_name,
                email: initialData.email || "",
                branch_id: initialData.branch_id || "",
                password: "",
            });
        }
    }, [initialData, form]);

    const selectedBranchId = form.watch('branch_id');
    const selectedBranch = branches?.find(b => b.id === selectedBranchId);

    // Auto-ID Hook (only use if not editing or if ID missing)
    const { data: autoId, isLoading: isIdLoading } = useNextEmployeeId(selectedBranch?.code);

    // Update form when ID changes (ONLY if creating new)
    useEffect(() => {
        if (!initialData && autoId) {
            form.setValue('employee_id', autoId);
        } else if (initialData) {
            form.setValue('employee_id', initialData.employee_id_display);
        }
    }, [autoId, form, initialData]);

    async function onSubmit(values: z.infer<typeof formSchema>) {
        try {
            if (initialData?.id) {
                // Update Logic
                if (initialData.branch_id !== values.branch_id) {
                    if (!window.confirm(t('admin_employees.form.transfer_confirm', { branch: selectedBranch?.name }))) {
                        return;
                    }
                }

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const updatePayload: any = {
                    full_name: values.full_name,
                    branch_id: values.branch_id
                };

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const { error } = await supabase
                    .from('profiles')
                    .update(updatePayload)
                    .eq('id', initialData.id);

                if (error) throw error;
                toast({ title: t('admin_employees.toasts.updated'), description: t('admin_employees.toasts.updated_desc') });

            } else {
                // Create Logic
                const { data, error } = await supabase.functions.invoke('admin-create-user', {
                    body: {
                        email: values.email,
                        password: values.password,
                        full_name: values.full_name,
                        branch_id: values.branch_id,
                        role: 'employee'
                    }
                });

                if (error) throw error;
                if (data && data.error) {
                    throw new Error(data.error);
                }

                toast({
                    title: t('admin_employees.toasts.created'),
                    description: t('admin_employees.toasts.created_desc')
                });
            }

            queryClient.invalidateQueries({ queryKey: ['employees'] });
            if (onSuccess) onSuccess();
            if (!initialData) form.reset();

        } catch (error: any) {
            console.error("Creation Error:", error);
            toast({
                title: t('admin_employees.toasts.error_title'),
                description: error.message || t('admin_employees.toasts.failed_create'),
                variant: "destructive"
            });
        }
    }

    return (
        <div className="grid grid-cols-1 gap-6">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                        control={form.control}
                        name="full_name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('employees.full_name')}</FormLabel>
                                <FormControl>
                                    <Input placeholder="John Doe" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {!initialData && (
                        <>
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('common.email')}</FormLabel>
                                        <FormControl>
                                            <Input type="email" placeholder="john@example.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('common.password')}</FormLabel>
                                        <FormControl>
                                            <Input type="password" placeholder="******" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="branch_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin_employees.form.assign_branch')}</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={t('admin_employees.form.select_branch')} />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {branches?.map((branch) => (
                                                <SelectItem key={branch.id} value={branch.id}>
                                                    {branch.name} ({branch.code})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="employee_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin_employees.form.auto_id')}</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Input {...field} disabled className="bg-gray-50" />
                                            {isIdLoading && !initialData && (
                                                <Loader2 className="absolute right-2 top-2.5 h-4 w-4 animate-spin text-gray-500" />
                                            )}
                                        </div>
                                    </FormControl>
                                    <FormDescription>
                                        {t('admin_employees.form.auto_id_desc')}
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {initialData ? t('admin_employees.form.update_btn') : t('admin_employees.form.create_btn')}
                    </Button>
                </form>
            </Form>
        </div>
    );
};
