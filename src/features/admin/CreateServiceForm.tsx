
import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

// Schema for a single step
const stepSchema = z.object({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    order: z.number().int(),
});

// Schema for a required document
const docSchema = z.object({
    name: z.string().min(1, "Document name is required"),
    description: z.string().optional(),
    required: z.boolean().default(true),
});

const formSchema = z.object({
    name_en: z.string().min(2, "English Name is required"),
    name_ar: z.string().min(2, "Arabic Name is required"),
    price: z.coerce.number().min(0),
    steps: z.array(stepSchema).default([]),
    required_docs: z.array(docSchema).default([]),
});

interface CreateServiceFormProps {
    initialData?: any | null;
    onSuccess?: () => void;
}

export const CreateServiceForm: React.FC<CreateServiceFormProps> = ({ initialData, onSuccess }) => {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { t } = useTranslation();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name_en: "",
            name_ar: "",
            price: 0,
            steps: [],
            required_docs: []
        }
    });

    const { fields: stepFields, append: appendStep, remove: removeStep } = useFieldArray({
        control: form.control,
        name: "steps"
    });

    const { fields: docFields, append: appendDoc, remove: removeDoc } = useFieldArray({
        control: form.control,
        name: "required_docs"
    });

    useEffect(() => {
        if (initialData) {
            form.reset({
                name_en: initialData.name_en,
                name_ar: initialData.name_ar,
                price: initialData.price,
                // Ensure JSON arrays are parsed correctly or provide defaults
                steps: Array.isArray(initialData.steps) ? initialData.steps : [],
                required_docs: Array.isArray(initialData.required_docs) ? initialData.required_docs : [],
            });
        }
    }, [initialData, form]);

    async function onSubmit(values: z.infer<typeof formSchema>) {
        try {
            // Ensure order is correct for steps (1-indexed based on array position)
            const stepsWithOrder = values.steps.map((step, index) => ({
                ...step,
                order: index + 1
            }));

            const payload = {
                ...values,
                steps: stepsWithOrder
            };

            if (initialData?.id) {
                const { error } = await supabase
                    .from('services')
                    .update(payload as any)
                    .eq('id', initialData.id);
                if (error) throw error;
                toast({ title: t('admin_services.toasts.updated'), description: t('admin_services.toasts.updated_desc') });
            } else {
                const { error } = await supabase
                    .from('services')
                    .insert(payload as any);
                if (error) throw error;
                toast({ title: t('admin_services.toasts.created'), description: t('admin_services.toasts.created_desc') });
            }

            queryClient.invalidateQueries({ queryKey: ['services'] });
            if (onSuccess) onSuccess();
            if (!initialData) form.reset();

        } catch (error: any) {
            toast({
                title: t('admin_services.toasts.error_title'),
                description: error.message,
                variant: "destructive"
            });
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="name_en"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin_services.form.name_en')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('admin_services.form.placeholders.name_en')} {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="name_ar"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin_services.form.name_ar')}</FormLabel>
                                <FormControl>
                                    <Input placeholder={t('admin_services.form.placeholders.name_ar')} className="text-right" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin_services.form.price')}</FormLabel>
                                <FormControl>
                                    <Input type="number" step="0.5" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <div className="space-y-4 border p-4 rounded-md bg-gray-50/50">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-sm">{t('admin_services.form.steps_section')}</h3>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => appendStep({ title: "", description: "", order: stepFields.length + 1 })}
                        >
                            <Plus className="h-3 w-3 mr-1" /> {t('admin_services.form.add_step')}
                        </Button>
                    </div>

                    {stepFields.map((field, index) => (
                        <div key={field.id} className="flex gap-2 items-start bg-white p-2 rounded border">
                            <span className="mt-2 text-xs font-mono text-gray-500 w-6">#{index + 1}</span>
                            <div className="flex-1 space-y-2">
                                <FormField
                                    control={form.control}
                                    name={`steps.${index}.title` as any}
                                    render={({ field }) => (
                                        <Input placeholder={t('admin_services.form.step_title')} className="h-8" {...field} />
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name={`steps.${index}.description` as any}
                                    render={({ field }) => (
                                        <Textarea placeholder={t('admin_services.form.step_desc')} className="h-16 text-xs resize-none" {...field} />
                                    )}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => removeStep(index)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                    {stepFields.length === 0 && <p className="text-xs text-gray-400 text-center italic">{t('admin_services.form.no_steps')}</p>}
                </div>

                <div className="space-y-4 border p-4 rounded-md bg-gray-50/50">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-sm">{t('admin_services.form.docs_section')}</h3>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => appendDoc({ name: "", description: "", required: true })}
                        >
                            <Plus className="h-3 w-3 mr-1" /> {t('admin_services.form.add_doc')}
                        </Button>
                    </div>

                    {docFields.map((field, index) => (
                        <div key={field.id} className="flex gap-2 items-center bg-white p-2 rounded border">
                            <div className="flex-1">
                                <FormField
                                    control={form.control}
                                    name={`required_docs.${index}.name` as any}
                                    render={({ field }) => (
                                        <Input placeholder={t('admin_services.form.doc_name')} className="h-8" {...field} />
                                    )}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => removeDoc(index)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                    {docFields.length === 0 && <p className="text-xs text-gray-400 text-center italic">{t('admin_services.form.no_docs')}</p>}
                </div>

                <Button type="submit" disabled={form.formState.isSubmitting} className="w-full">
                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {initialData ? t('admin_services.form.save_btn') : t('admin_services.form.create_btn')}
                </Button>
            </form>
        </Form>
    );
};
