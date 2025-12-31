
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from '@/hooks/use-toast';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const formSchema = z.object({
    issue_text: z.string().min(5, "Please describe the issue in detail."),
});

interface IssueReportModalProps {
    ticketId: string;
    onReported: () => void;
}

export const IssueReportModal: React.FC<IssueReportModalProps> = ({ ticketId, onReported }) => {
    const [open, setOpen] = React.useState(false);
    const { toast } = useToast();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            issue_text: "",
        }
    });

    async function onSubmit(values: z.infer<typeof formSchema>) {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            // 1. Create Issue Record
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error: issueError } = await (supabase.from('ticket_issues') as any).insert({
                ticket_id: ticketId,
                issue_text: values.issue_text,
                reported_by: user.id,
                is_resolved: false
            });
            if (issueError) throw issueError;

            // 2. Update Ticket Status to BLOCKED
            // 2. Update Ticket Status to BLOCKED
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error: ticketError } = await (supabase.from('tickets') as any)
                .update({ status: 'blocked' })
                .eq('id', ticketId);

            if (ticketError) throw ticketError;

            toast({
                title: "Issue Reported",
                description: "Ticket has been marked as BLOCKED.",
                variant: 'destructive'
            });

            setOpen(false);
            form.reset();
            onReported();

        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive"
            });
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="destructive" className="gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Report Issue
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Report an Issue</DialogTitle>
                    <DialogDescription>
                        Describe the problem preventing this ticket from proceeding. This will notify the admin.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="issue_text"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Issue Description</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Client missing ID Copy..."
                                            className="min-h-[100px]"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                            <Button type="submit" variant="destructive" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Submit Report
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
