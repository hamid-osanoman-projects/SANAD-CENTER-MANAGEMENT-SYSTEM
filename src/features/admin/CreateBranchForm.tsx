
import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { BranchExample } from './BranchExample';
import { Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { Database } from '@/types/supabase';
import { useTranslation } from 'react-i18next';

const formSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    code: z.string().length(4, "Code must be exactly 4 characters").transform(v => v.toUpperCase()),
    theme_color: z.string().regex(/^#[0-9A-F]{6}$/i, "Must be a valid HEX color"),
    location: z.string().optional(),
});

interface CreateBranchFormProps {
    initialData?: {
        id: string;
        name: string;
        code: string;
        theme_color: string;
        location?: string | null;
    } | null;
    onSuccess?: () => void;
}

export const CreateBranchForm: React.FC<CreateBranchFormProps> = ({ initialData, onSuccess }) => {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: "",
            code: "",
            theme_color: "#000000",
            location: ""
        }
    });

    useEffect(() => {
        if (initialData) {
            form.reset({
                name: initialData.name,
                code: initialData.code,
                theme_color: initialData.theme_color,
                location: initialData.location || ""
            });
        }
    }, [initialData, form]);

    const watchedColor = form.watch('theme_color');
    const watchedName = form.watch('name');

    async function onSubmit(values: z.infer<typeof formSchema>) {
        try {
            if (initialData?.id) {
                // Update
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const { error } = await supabase
                    .from('branches')
                    .update(values as any)
                    .eq('id', initialData.id);
                if (error) throw error;
                toast({ title: t('admin_branches.toasts.updated'), description: t('admin_branches.toasts.updated_desc') });
            } else {
                // Create
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const { error } = await supabase.from('branches').insert(values as any);
                if (error) throw error;
                toast({ title: t('admin_branches.toasts.created'), description: t('admin_branches.toasts.created_desc', { name: values.name }) });
            }

            queryClient.invalidateQueries({ queryKey: ['branches'] });
            if (onSuccess) onSuccess();
            if (!initialData) form.reset(); // Only reset on create

        } catch (error: any) {
            toast({
                title: t('admin_branches.toasts.error_title'),
                description: error.message,
                variant: "destructive"
            });
        }
    }

    return (
        <div className="grid grid-cols-1 gap-8">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin_branches.form.name_label')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('admin_branches.form.placeholders.name')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="code"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin_branches.form.code_label')}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t('admin_branches.form.placeholders.code')} maxLength={4} {...field} disabled={!!initialData} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="location"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin_branches.form.location_label')}</FormLabel>
                                    <FormControl>
                                        <Input placeholder={t('admin_branches.form.placeholders.location')} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <FormField
                        control={form.control}
                        name="theme_color"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin_branches.form.brand_color')}</FormLabel>
                                <div className="flex gap-4 items-center">
                                    <FormControl>
                                        <div className="relative w-full">
                                            <Input type="color" className="h-10 w-20 p-1 cursor-pointer" {...field} />
                                            <div className="absolute left-24 top-2 text-sm text-gray-500">{field.value}</div>
                                        </div>
                                    </FormControl>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <div className="bg-gray-50 p-3 rounded border">
                        <h4 className="text-xs font-semibold text-gray-500 mb-2">{t('admin_branches.form.preview')}</h4>
                        <BranchExample color={watchedColor} name={watchedName} />
                    </div>

                    <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {initialData ? t('admin_branches.form.update_btn') : t('admin_branches.form.create_btn')}
                    </Button>
                </form>
            </Form>
        </div>
    );
};
