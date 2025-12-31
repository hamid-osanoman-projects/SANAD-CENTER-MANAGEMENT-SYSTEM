
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from "@/components/ui/badge";
import { DocumentUpload } from './DocumentUpload';
import { Loader2, Clock, CheckCircle2, FileText, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TicketDetail = any;

export const ClientTicketView: React.FC = () => {
    const { t, i18n } = useTranslation();
    const { ticketId } = useParams();
    const { user } = useAuth();
    console.log("ClientTicketView render. TicketId:", ticketId, "User:", user?.id);

    const { data: ticket, isLoading, error } = useQuery({
        queryKey: ['clientTicket', ticketId, user?.id],
        queryFn: async () => {
            console.log("Fetching ticket details for:", ticketId);
            if (!user) throw new Error("Please log in to view your tickets.");
            if (!ticketId) throw new Error("No ticket ID specified.");

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { data, error } = await supabase
                .from('tickets')
                .select(`
                    *,
                    services ( name_en, name_ar, steps ),
                    ticket_attachments ( * )
                `)
                .eq('id', ticketId)
                .single();

            if (error) {
                console.error("Supabase error fetching ticket:", error);
                if (error.code === 'PGRST116') throw new Error("Ticket not found");
                throw error;
            }
            console.log("Ticket details fetched:", data);
            return data as any as TicketDetail;
        },
        enabled: !!user && !!ticketId,
        retry: 1
    });

    if (isLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin text-brand-primary" /></div>;
    if (error) return <div className="p-8 text-red-500 text-center">{(error as Error).message}</div>;

    if (!ticket) return null;

    const steps = ticket.services?.steps || [];
    const currentStepIndex = ticket.current_step_index || 0;
    const currentStep = steps[currentStepIndex];
    const isCompleted = ticket.status === 'completed';
    const isCancelled = ticket.status === 'cancelled';

    return (
        <div className="max-w-md md:max-w-2xl mx-auto p-4 space-y-6 pb-20">
            {/* Header / Status Card */}
            <div className={`rounded-2xl p-6 text-white shadow-lg ${isCompleted ? 'bg-green-600' : isCancelled ? 'bg-red-600' : 'bg-gradient-to-r from-brand-primary to-blue-600'}`}>
                <div className="flex justify-between items-start mb-4">
                    <h1 className="text-2xl font-bold">{i18n.language === 'ar' ? ticket.services?.name_ar : ticket.services?.name_en}</h1>
                    <Badge className="bg-white/20 text-white border-0 hover:bg-white/30 backdrop-blur-sm">
                        {t(`tickets.status_${ticket.status}`)}
                    </Badge>
                </div>
                <div className="flex items-center gap-2 text-white/90 text-sm">
                    <Clock className="h-4 w-4" />
                    <span>{t('client_ticket.started')} {format(new Date(ticket.created_at), 'MMM d')}</span>
                </div>
                <div className="mt-6">
                    <div className="text-sm text-white/80 mb-1">{t('client_ticket.queue_number')}</div>
                    <div className="text-4xl font-mono font-bold tracking-wider">
                        {ticket.ticket_number || '---'}
                    </div>
                </div>
            </div>

            {/* Current Step or Completion Status */}
            <Card className={`border-l-4 shadow-sm ${isCompleted ? 'border-l-green-500' : isCancelled ? 'border-l-red-500' : 'border-l-brand-primary'}`}>
                <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                        {isCompleted ? (
                            <>
                                <CheckCircle className="h-5 w-5 text-green-500" />
                                {t('client_ticket.status.completed')}
                            </>
                        ) : isCancelled ? (
                            <>
                                <CheckCircle2 className="h-5 w-5 text-red-500" />
                                {t('client_ticket.status.cancelled')}
                            </>
                        ) : (
                            <>
                                <Loader2 className="h-5 w-5 text-brand-primary animate-spin" />
                                {t('client_ticket.status.in_progress')}
                            </>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isCompleted ? (
                        <div>
                            <h3 className="font-semibold text-lg">{t('client_ticket.messages.completed_title')}</h3>
                            <p className="text-gray-500 text-sm mt-1">{t('client_ticket.messages.completed_desc')}</p>
                        </div>
                    ) : isCancelled ? (
                        <div>
                            <h3 className="font-semibold text-lg">{t('client_ticket.messages.cancelled_title')}</h3>
                            <p className="text-gray-500 text-sm mt-1">{t('client_ticket.messages.cancelled_desc')}</p>
                        </div>
                    ) : (
                        <div>
                            <h3 className="font-semibold text-lg">{currentStep?.title || t('client_ticket.messages.processing')}</h3>
                            <p className="text-gray-500 text-sm mt-1">{currentStep?.description}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Documents Section */}
            <div>
                <h3 className="font-semibold text-gray-700 mb-3 px-1">{isCompleted ? t('client_ticket.uploaded_docs') : t('client_ticket.required_docs')}</h3>

                {isCompleted ? (
                    <div className="bg-white rounded-lg border border-gray-200 divide-y">
                        {ticket.ticket_attachments && ticket.ticket_attachments.length > 0 ? (
                            ticket.ticket_attachments.map((doc: any) => (
                                <div key={doc.id} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-blue-100 p-2 rounded-lg">
                                            <FileText className="w-4 h-4 text-brand-primary" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-sm text-gray-900">{doc.file_name}</p>
                                            <p className="text-xs text-gray-500">{new Date(doc.created_at).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                    <a
                                        href={`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/ticket-documents/${doc.file_path}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-medium text-brand-primary hover:underline"
                                    >
                                        {t('client_finance.view_download').split(' ')[0]}
                                    </a>
                                </div>
                            ))
                        ) : (
                            <div className="p-4 text-center text-sm text-gray-500">{t('client_ticket.no_docs_uploaded')}</div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3">
                        <DocumentUpload ticketId={ticket.id} docName="ID Copy / Passport" />
                        <DocumentUpload ticketId={ticket.id} docName="Application Form" />
                        <DocumentUpload ticketId={ticket.id} docName="Proof of Payment" />
                    </div>
                )}
            </div>

            {/* Timeline / History (Collapsed or Simple) */}
            <div className="pt-4">
                <h3 className="font-semibold text-gray-700 mb-3 px-1">{t('client_ticket.steps_history')}</h3>
                <div className="space-y-4 pl-2 border-l-2 border-gray-100 ml-2">
                    {steps.map((step: any, idx: number) => (
                        <div key={idx} className="relative pl-6 pb-2">
                            <div className={`absolute -left-[9px] top-0 h-4 w-4 rounded-full border-2 ${idx < currentStepIndex ? 'bg-green-500 border-green-500' : idx === currentStepIndex ? 'bg-white border-brand-primary' : 'bg-white border-gray-300'}`}>
                                {idx < currentStepIndex && <CheckCircle2 className="h-3 w-3 text-white absolute left-0 top-0" />}
                            </div>
                            <div className={`${idx < currentStepIndex ? 'text-gray-400 line-through' : idx === currentStepIndex ? 'font-medium text-gray-900' : 'text-gray-400'}`}>
                                {step.title}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
