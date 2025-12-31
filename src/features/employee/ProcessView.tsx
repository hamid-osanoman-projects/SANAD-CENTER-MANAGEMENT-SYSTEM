
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useNotifications } from '@/features/notifications';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { IssueReportModal } from './IssueReportModal';
import { DocumentUploader } from '@/features/tickets/DocumentUploader';
import { Loader2, ArrowLeft, CheckCircle2, DollarSign, FileText, Trash2, PlusCircle } from 'lucide-react';
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/hooks/use-toast';
import { CreateInvoiceModal, PaymentModal } from '@/features/finance';
import type { Invoice } from '@/features/finance';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TicketDetail = any;

// Define structure for steps stored in JSONB
interface ServiceStep {
    id: string;
    title: string;
    description?: string;
}

interface TicketAttachment {
    id: string;
    file_name: string;
    file_path: string;
    created_at: string;
}

export const ProcessView: React.FC = () => {
    const { ticketId } = useParams<{ ticketId: string }>();
    const navigate = useNavigate();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { sendNotification } = useNotifications();

    const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
    const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
    const [stepNote, setStepNote] = useState('');

    const { data: ticket, isLoading, error } = useQuery({
        queryKey: ['ticket', ticketId],
        queryFn: async () => {
            if (!ticketId) throw new Error("No Ticket ID");
            const { data, error } = await supabase
                .from('tickets')
                .select(`
                    *,
                    services ( name_en, name_ar, steps, price ),
                    profiles ( id, full_name, employee_id_display )
                `)
                .eq('id', ticketId)
                .single();

            if (error) throw error;
            return data as unknown as TicketDetail;
        },
        enabled: !!ticketId
    });

    const { data: invoice } = useQuery({
        queryKey: ['ticket-invoice', ticketId],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('invoices')
                .select('*')
                .eq('ticket_id', ticketId || '')
                .maybeSingle();

            if (error) throw error;
            return data as Invoice | null;
        },
        enabled: !!ticketId
    });

    const { data: attachments, refetch: refetchAttachments } = useQuery({
        queryKey: ['ticket-attachments', ticketId],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('ticket_attachments')
                .select('*')
                .eq('ticket_id', ticketId || '');
            if (error) throw error;
            return data as TicketAttachment[];
        },
        enabled: !!ticketId
    });

    const updateStepMutation = useMutation({
        mutationFn: async ({ newIndex, updatedNotes }: { newIndex: number, updatedNotes: any }) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error } = await (supabase.from('tickets') as any)
                .update({
                    current_step_index: newIndex,
                    step_notes: updatedNotes
                })
                .eq('id', ticketId);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
            toast({ title: "Progress Saved" });
        },
        onError: (err) => {
            toast({ title: "Error", description: err.message, variant: 'destructive' });
        }
    });

    const deleteDocumentMutation = useMutation({
        mutationFn: async (attachmentId: string) => {
            const { error } = await supabase
                .from('ticket_attachments')
                .delete()
                .eq('id', attachmentId);
            if (error) throw error;
        },
        onSuccess: () => {
            toast({ title: "Document Removed" });
            refetchAttachments();
        },
        onError: (err) => {
            toast({ title: "Error", description: (err as Error).message, variant: 'destructive' });
        }
    });

    const completeTicketMutation = useMutation({
        mutationFn: async () => {
            // 1. Check Invoice Status
            if (!invoice) {
                throw new Error("Cannot complete ticket: Invoice not generated.");
            }
            if (invoice.status !== 'paid') {
                throw new Error("Cannot complete ticket: Payment not received.");
            }

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error } = await (supabase.from('tickets') as any)
                .update({ status: 'completed' })
                .eq('id', ticketId);
            if (error) throw error;
        },
        onSuccess: () => {
            // Send Notification
            if (ticket?.profiles?.id) {
                sendNotification({
                    userId: ticket.profiles.id,
                    type: 'success',
                    title: 'Ticket Completed',
                    message: `Your ticket for ${ticket.services?.name_en} has been completed!`,
                    link: `/client/works/${ticketId}`
                });
            }
            queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
            toast({ title: "Ticket Completed!", className: "bg-green-500 text-white" });
            navigate('/employee/works');
        },
        onError: (err: any) => {
            toast({
                title: "Validation Error",
                description: err.message,
                variant: 'destructive'
            });
        }
    });

    if (isLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>;
    if (error || !ticket) return <div className="p-8 text-red-500">Error loading ticket.</div>;

    // Parse steps safely
    const steps = (ticket.services?.steps as unknown as ServiceStep[]) || [];
    const currentStep = ticket.current_step_index || 0;

    const handleStepCheck = (index: number) => {
        if (index === currentStep) {
            // Merge new note
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const currentNotes = (ticket.step_notes as Record<string, string>) || {};
            const updatedNotes = { ...currentNotes, [index.toString()]: stepNote };

            updateStepMutation.mutate({ newIndex: index + 1, updatedNotes });
            setStepNote(''); // Reset
        }
    };

    const isCompleted = ticket.status === 'completed';

    return (
        <div className="max-w-4xl mx-auto p-4 space-y-6">
            <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/employee/works')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">{ticket.services?.name_en}</h1>
                        <p className="text-muted-foreground">Client: {ticket.profiles?.full_name}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {/* Invoice Actions */}
                    {!invoice && (
                        <Button variant="outline" onClick={() => setIsInvoiceModalOpen(true)}>
                            <FileText className="mr-2 h-4 w-4" /> Generate Invoice
                        </Button>
                    )}

                    {invoice && invoice.status === 'unpaid' && (
                        <Button variant="default" className="bg-orange-500 hover:bg-orange-600" onClick={() => setSelectedInvoiceForPayment(invoice)}>
                            <DollarSign className="mr-2 h-4 w-4" /> Collect Payment
                        </Button>
                    )}

                    {invoice && invoice.status === 'paid' && (
                        <div className="flex items-center text-green-600 font-medium px-4 py-2 bg-green-50 rounded-md border border-green-200">
                            <CheckCircle2 className="h-4 w-4 mr-2" /> Paid
                        </div>
                    )}

                    {ticket.status !== 'completed' && <IssueReportModal ticketId={ticket.id} onReported={() => queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] })} />}
                </div>
            </div>

            {ticket.status === 'blocked' && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                    <h3 className="text-red-800 font-bold">Ticket Blocked</h3>
                    <p className="text-red-700 text-sm">There is an outstanding issue reported. Please resolve it before proceeding.</p>
                </div>
            )}

            <Tabs defaultValue="workflow" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="workflow">Service Workflow</TabsTrigger>
                    <TabsTrigger value="documents">Digital Folder</TabsTrigger>
                </TabsList>

                <TabsContent value="workflow" className="space-y-6">
                    <div className="md:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Service Workflow</CardTitle>
                                <CardDescription>Follow the steps to complete the {ticket.services?.name_en}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-0">
                                {steps.length === 0 ? (
                                    <div className="text-gray-500 italic p-4">No steps defined for this service.</div>
                                ) : (
                                    <div className="relative border-l-2 border-gray-200 ml-4 space-y-8 py-4">
                                        {steps.map((step, index) => (
                                            <div key={step.id || index} className="relative pl-8">
                                                {/* Timeline Dot */}
                                                <div className={`absolute -left-[9px] top-0 h-4 w-4 rounded-full border-2 ${index < currentStep
                                                    ? 'bg-green-500 border-green-500'
                                                    : index === currentStep
                                                        ? 'bg-white border-brand-primary animate-pulse'
                                                        : 'bg-white border-gray-300'
                                                    }`} />

                                                <div className={`transition-all ${index === currentStep ? 'scale-105 origin-left' : ''}`}>
                                                    <h4 className={`font-semibold text-lg flex items-center gap-2 ${index < currentStep ? 'text-green-600' : index === currentStep ? 'text-brand-primary' : 'text-gray-500'
                                                        }`}>
                                                        Step {index + 1}: {step.title}
                                                        {index < currentStep && <CheckCircle2 className="h-5 w-5" />}
                                                    </h4>

                                                    <p className="text-gray-500 mt-1 mb-3">{step.description || "No description provided."}</p>

                                                    {/* Step Actions (Only active if current step) */}
                                                    {index === currentStep && (
                                                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mt-2 space-y-3">
                                                            <div className="text-sm font-medium">Step Actions:</div>
                                                            <Textarea
                                                                placeholder="Add notes or comments about this step..."
                                                                value={stepNote}
                                                                onChange={(e) => setStepNote(e.target.value)}
                                                                className="bg-white"
                                                            />
                                                            <div className="flex flex-wrap gap-2">
                                                                <Button size="sm" onClick={() => handleStepCheck(index)}>
                                                                    Complete Step & Save Note
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    )}
                                                    {/* Display Past Notes */}
                                                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                                    {ticket.step_notes && (ticket.step_notes as Record<string, string>)[index.toString()] && (
                                                        <div className="mt-2 p-3 bg-yellow-50 text-sm text-yellow-800 rounded border border-yellow-200">
                                                            <strong>Note:</strong> {(ticket.step_notes as Record<string, string>)[index.toString()]}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="documents" className="space-y-6">
                    <div className="space-y-6">
                        <Card className="h-full flex flex-col">
                            <CardHeader className="bg-yellow-50/50 border-b">
                                <CardTitle className="flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-yellow-600" />
                                    Digital Folder
                                </CardTitle>
                                <CardDescription>Client documents for this service</CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 p-0">
                                {/* 1. Required Documents Checklist */}
                                <div className="bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Required Checklist
                                </div>
                                <div className="divide-y border-b">
                                    {['ID Card', 'CR Copy', 'Chamber Certificate'].map((docName) => {
                                        // Find if this requirement is met (Check file_path as it contains the strict tag)
                                        const matchedFile = attachments?.find(a => a.file_path.includes(docName.replace(/\s+/g, '_')));

                                        if (matchedFile) {
                                            // Render COMPLETED Requirement
                                            return (
                                                <div key={docName} className="p-3 flex items-center justify-between bg-green-50/30 hover:bg-green-50/50 transition-colors">
                                                    <div className="flex items-center gap-3 overflow-hidden">
                                                        <div className="bg-green-100 text-green-600 p-2 rounded-lg shrink-0">
                                                            <CheckCircle2 className="h-4 w-4" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-sm font-semibold text-gray-900">{docName}</div>
                                                            <div className="text-xs text-green-600 truncate flex items-center gap-1">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                                                                Uploaded: {matchedFile.file_name}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Button variant="ghost" size="sm" onClick={() => window.open(`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/ticket-documents/${matchedFile.file_path}`, '_blank')}>
                                                            View
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => deleteDocumentMutation.mutate(matchedFile.id)}>
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            );
                                        }

                                        // Render PENDING Requirement
                                        return (
                                            <div key={docName} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50 transition-colors">
                                                <div className="flex items-center gap-3">
                                                    <div className="bg-amber-100 text-amber-600 p-2 rounded-lg grayscale">
                                                        <FileText className="h-4 w-4" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-700">{docName}</div>
                                                        <div className="text-xs text-amber-600 font-medium">Pending Upload</div>
                                                    </div>
                                                </div>
                                                <div className="shrink-0 w-full sm:w-auto">
                                                    <DocumentUploader
                                                        ticketId={ticket.id}
                                                        docName={docName}
                                                        onUploadComplete={() => refetchAttachments()}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* 2. Additional / Other Files */}
                                {attachments && attachments.filter(a => !['ID_Card', 'CR_Copy', 'Chamber_Certificate'].some(req => a.file_path.includes(req))).length > 0 && (
                                    <>
                                        <div className="bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                            Additional Files
                                        </div>
                                        <div className="divide-y border-b">
                                            {attachments
                                                .filter(a => !['ID_Card', 'CR_Copy', 'Chamber_Certificate'].some(req => a.file_path.includes(req)))
                                                .map((file) => (
                                                    <div key={file.id} className="p-3 flex items-center justify-between hover:bg-gray-50">
                                                        <div className="flex items-center gap-3 overflow-hidden">
                                                            <div className="bg-gray-200 text-gray-600 p-2 rounded-lg shrink-0">
                                                                <FileText className="h-4 w-4" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="text-sm font-medium truncate">{file.file_name}</div>
                                                                <div className="text-xs text-muted-foreground">{new Date(file.created_at).toLocaleDateString()}</div>
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-2">
                                                            <Button variant="ghost" size="sm" onClick={() => window.open(`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/ticket-documents/${file.file_path}`, '_blank')}>
                                                                View
                                                            </Button>
                                                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => deleteDocumentMutation.mutate(file.id)}>
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    </>
                                )}

                                {/* 3. Generic Uploader */}
                                <div className="p-4 bg-gray-50/30">
                                    <div className="text-xs font-medium mb-2 text-gray-500 flex items-center gap-2">
                                        <PlusCircle className="h-3 w-3" />
                                        Add Optional Document
                                    </div>
                                    <DocumentUploader
                                        ticketId={ticket.id}
                                        docName="Other_Document"
                                        onUploadComplete={() => refetchAttachments()}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-4 border-t pt-4">
                <Button
                    size="lg"
                    className="w-full md:w-auto"
                    disabled={currentStep < steps.length || isCompleted || ticket.status === 'blocked'}
                    onClick={() => completeTicketMutation.mutate()}
                >
                    {isCompleted ? <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Completed</span> : "Mark as Completed"}
                </Button>

                {/* Modals */}
                <CreateInvoiceModal
                    isOpen={isInvoiceModalOpen}
                    onClose={() => setIsInvoiceModalOpen(false)}
                    ticketId={ticket.id}
                    clientId={ticket.profiles?.id}
                    initialAmount={ticket.services?.price || 0}
                    onSuccess={() => queryClient.invalidateQueries({ queryKey: ['ticket-invoice', ticketId] })}
                />

                {selectedInvoiceForPayment && (
                    <PaymentModal
                        isOpen={!!selectedInvoiceForPayment}
                        onClose={() => setSelectedInvoiceForPayment(null)}
                        invoice={selectedInvoiceForPayment}
                        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['ticket-invoice', ticketId] })}
                    />
                )}
            </div>
        </div>
    );
};
