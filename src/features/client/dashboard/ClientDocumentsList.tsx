import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import {
    Card,
    CardContent,
} from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Loader2, FileText, ExternalLink } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { format } from 'date-fns';

export const ClientDocumentsList: React.FC = () => {
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';
    const { user } = useAuth();

    const { data: documents, isLoading } = useQuery({
        queryKey: ['client-documents', user?.id],
        queryFn: async () => {
            if (!user) return [];

            // Fetch attachments linked to tickets owned by this client
            // We use !inner join to filter by ticket's client_id if needed, 
            // but since we are the client, checking ticket ownership is implicit if RLS is set up correctly (Client sees own tickets).
            // However, a direct join is safest.
            const { data, error } = await supabase
                .from('ticket_attachments')
                .select(`
                    *,
                    ticket:tickets!inner(
                        id,
                        service:services(name_en, name_ar)
                    )
                `)
                .eq('ticket.client_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!user
    });

    const handleViewDocument = async (path: string) => {
        try {
            const { data, error } = await supabase
                .storage
                .from('ticket-documents')
                .createSignedUrl(path, 3600);

            if (error) throw error;
            if (data?.signedUrl) {
                window.open(data.signedUrl, '_blank');
            }
        } catch (err) {
            console.error('Error viewing document:', err);
            alert(t('client_documents.error_open'));
        }
    };

    if (isLoading) return <div className="text-center p-8"><Loader2 className="animate-spin mx-auto" /></div>;

    if (!documents || documents.length === 0) {
        return (
            <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed">
                <p className="text-muted-foreground">{t('client_documents.no_docs')}</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc: any) => (
                <Card key={doc.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className="bg-orange-100 p-2 rounded-lg text-orange-600 flex-shrink-0">
                                <FileText className="h-6 w-6" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-medium truncate text-sm" title={doc.file_name}>{doc.file_name}</p>
                                <p className="text-xs text-muted-foreground truncate">
                                    {isAr ? doc.ticket?.service?.name_ar : doc.ticket?.service?.name_en} • {format(new Date(doc.created_at), 'MMM d, yyyy')}
                                </p>
                            </div>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => handleViewDocument(doc.file_path)}>
                            <ExternalLink className="h-4 w-4" />
                        </Button>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
};
