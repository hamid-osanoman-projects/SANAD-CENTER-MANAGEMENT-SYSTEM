import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/features/auth/AuthContext';
import { Loader2 } from 'lucide-react';

const invoiceSchema = z.object({
    amount: z.coerce.number().min(0, "Amount must be positive"),
    discount_amount: z.coerce.number().min(0).optional(),
    tax_amount: z.coerce.number().min(0).optional(),
    notes: z.string().optional(),
    due_date: z.string().optional(),
});

type InvoiceFormValues = z.infer<typeof invoiceSchema>;

interface CreateInvoiceModalProps {
    ticketId: string;
    clientId: string;
    initialAmount?: number;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export const CreateInvoiceModal: React.FC<CreateInvoiceModalProps> = ({ ticketId, clientId, initialAmount, isOpen, onClose, onSuccess }) => {
    const { toast } = useToast();
    const { profile } = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    const form = useForm<InvoiceFormValues>({
        resolver: zodResolver(invoiceSchema) as any,
        defaultValues: {
            amount: initialAmount || 0,
            discount_amount: 0,
            tax_amount: 0,
            notes: '',
            due_date: '',
        },
    });

    // Calculate total for preview
    const amount = form.watch('amount');
    const discount = form.watch('discount_amount') || 0;
    const tax = form.watch('tax_amount') || 0;
    const total = (Number(amount) - Number(discount)) + Number(tax);

    const onSubmit = async (values: InvoiceFormValues) => {
        setIsLoading(true);
        try {
            if (!profile?.branch_id) throw new Error("Branch ID not found. Please relogin.");

            const { error } = await (supabase.from('invoices') as any).insert({
                ticket_id: ticketId,
                client_id: clientId,
                branch_id: profile.branch_id,
                amount: values.amount,
                discount_amount: values.discount_amount || 0,
                tax_amount: values.tax_amount || 0,
                notes: values.notes,
                status: 'unpaid',
                due_date: values.due_date || null
            });

            if (error) throw error;

            toast({ title: "Invoice Created", description: "You can now collect payment." });
            onSuccess();
            onClose();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message,
                variant: 'destructive'
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Generate Invoice</DialogTitle>
                    <DialogDescription>
                        Create a bill with tax and discounts.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit((v) => onSubmit(v as unknown as InvoiceFormValues))} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Service Fee (OMR)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.100" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="due_date"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Due Date</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="discount_amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Discount (OMR)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.100" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="tax_amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tax / VAT (OMR)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.100" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="p-3 bg-gray-50 rounded-lg flex justify-between items-center font-bold text-lg">
                            <span>Net Total:</span>
                            <span className="text-brand-primary">{total.toFixed(3)} OMR</span>
                        </div>

                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description / Notes</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Add details..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading ? <Loader2 className="animate-spin h-4 w-4" /> : "Create Invoice"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
