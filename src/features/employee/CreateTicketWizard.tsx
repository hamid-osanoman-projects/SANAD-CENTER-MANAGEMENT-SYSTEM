import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from "@/components/ui/input";
import { Search, User, FileText, CheckCircle2, ChevronRight, ChevronLeft, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/types/supabase';
import { useNotifications } from '@/features/notifications';
import { useTranslation } from 'react-i18next';

type Profile = Database['public']['Tables']['profiles']['Row'];
type Service = Database['public']['Tables']['services']['Row'];

interface CreateTicketWizardProps {
    onComplete?: () => void;
    onCancel?: () => void;
}

export const CreateTicketWizard: React.FC<CreateTicketWizardProps> = ({ onComplete, onCancel }) => {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const { sendNotification } = useNotifications();
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';
    const [step, setStep] = useState(1);

    // Selection state
    const [selectedClient, setSelectedClient] = useState<Profile | null>(null);
    const [selectedService, setSelectedService] = useState<Service | null>(null);
    const [clientSearch, setClientSearch] = useState('');

    // Fetch Clients
    const { data: clients } = useQuery({
        queryKey: ['clients-search'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'client')
                .order('full_name');
            if (error) throw error;
            return data as Profile[];
        }
    });

    // Fetch Services
    const { data: services } = useQuery({
        queryKey: ['services-list'],
        queryFn: async () => {
            const { data, error } = await supabase.from('services').select('*').order('name_en');
            if (error) throw error;
            return data as Service[];
        }
    });

    // Mutation to Create Ticket
    const createTicketMutation = useMutation({
        mutationFn: async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            const { data: profileData } = await supabase.from('profiles').select('branch_id').eq('id', user.id).single();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const profile = profileData as { branch_id: string } | null;

            if (!profile?.branch_id) throw new Error("Employee has no branch assigned");
            if (!selectedClient || !selectedService) throw new Error("Missing selection");

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const payload: any = {
                client_id: selectedClient.id,
                service_id: selectedService.id,
                branch_id: profile.branch_id,
                status: 'pending',
                current_step_index: 0,
            };

            const { data, error } = await supabase.from('tickets').insert(payload).select().single();
            if (error) throw error;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return data as any;
        },
        onSuccess: (data) => {
            toast({ title: t('common.submit'), description: "Successfully created new service case." });
            if (selectedClient && selectedService) {
                sendNotification({
                    userId: selectedClient.id,
                    type: 'info',
                    title: 'Service Started',
                    message: `New service #${data.ticket_number} has been started.`,
                    link: `/client/works/${data.id}`
                });
            }
            queryClient.invalidateQueries({ queryKey: ['employee-tickets-board'] }); // Invalidate board query
            if (onComplete) onComplete();
        },
        onError: (error: Error) => {
            toast({
                title: "Creation Failed",
                description: error.message,
                variant: "destructive"
            });
        }
    });

    const filteredClients = clients?.filter(c =>
        c.full_name?.toLowerCase().includes(clientSearch.toLowerCase())
    );

    const handleNext = () => setStep(prev => prev + 1);
    const handleBack = () => setStep(prev => prev - 1);

    return (
        <div className="flex flex-col h-full bg-white ">
            {/* Stepper */}
            <div className="flex justify-center items-center gap-4 text-sm font-medium py-6 bg-gray-50 border-b mb-4">
                <div className={`flex items-center gap-2 ${step >= 1 ? 'text-brand-primary' : 'text-gray-400'}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border ${step >= 1 ? 'border-brand-primary bg-brand-primary/10' : 'border-gray-300'}`}>1</div>
                    {t('employees.steps.client')}
                </div>
                <div className="w-8 h-[1px] bg-gray-200" />
                <div className={`flex items-center gap-2 ${step >= 2 ? 'text-brand-primary' : 'text-gray-400'}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border ${step >= 2 ? 'border-brand-primary bg-brand-primary/10' : 'border-gray-300'}`}>2</div>
                    {t('employees.steps.service')}
                </div>
                <div className="w-8 h-[1px] bg-gray-200" />
                <div className={`flex items-center gap-2 ${step >= 3 ? 'text-brand-primary' : 'text-gray-400'}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border ${step >= 3 ? 'border-brand-primary bg-brand-primary/10' : 'border-gray-300'}`}>3</div>
                    {t('employees.steps.review')}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6">
                {/* STEP 1: Client */}
                {step === 1 && (
                    <div className="space-y-4">
                        <div className="relative">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('employees.search_client')}
                                className="pl-8"
                                value={clientSearch}
                                onChange={(e) => setClientSearch(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                            {filteredClients?.slice(0, 10).map(client => (
                                <div
                                    key={client.id}
                                    onClick={() => setSelectedClient(client)}
                                    className={`p-3 rounded-md border cursor-pointer hover:bg-gray-50 flex items-center gap-3 transition-colors ${selectedClient?.id === client.id ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary' : ''}`}
                                >
                                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold shrink-0">
                                        {client.full_name?.charAt(0) || 'U'}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-sm">{client.full_name}</p>
                                        <p className="text-xs text-muted-foreground">ID: {client.id.slice(0, 8)}</p>
                                    </div>
                                    {selectedClient?.id === client.id && <CheckCircle2 className="ml-auto w-5 h-5 text-brand-primary" />}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* STEP 2: Service */}
                {step === 2 && (
                    <div className="grid grid-cols-1 gap-3">
                        {services?.map(service => (
                            <div
                                key={service.id}
                                onClick={() => setSelectedService(service)}
                                className={`p-4 rounded-lg border cursor-pointer hover:shadow-sm transition-all flex flex-col items-start gap-2 ${selectedService?.id === service.id ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary' : ''}`}
                            >
                                <div className="flex justify-between w-full">
                                    <span className="font-semibold">{isAr ? service.name_ar || service.name_en : service.name_en}</span>
                                    {selectedService?.id === service.id && <CheckCircle2 className="w-5 h-5 text-brand-primary" />}
                                </div>
                                <span className="text-sm text-muted-foreground">{service.price} OMR</span>
                            </div>
                        ))}
                    </div>
                )}

                {/* STEP 3: Review */}
                {step === 3 && (
                    <div className="space-y-6 py-4">
                        <div className="p-4 border rounded-md flex items-center gap-4 bg-gray-50">
                            <User className="w-6 h-6 text-gray-500" />
                            <div>
                                <p className="text-xs text-muted-foreground">{t('employees.steps.client')}</p>
                                <p className="font-semibold">{selectedClient?.full_name}</p>
                            </div>
                        </div>
                        <div className="p-4 border rounded-md flex items-center gap-4 bg-gray-50">
                            <FileText className="w-6 h-6 text-gray-500" />
                            <div>
                                <p className="text-xs text-muted-foreground">{t('employees.steps.service')}</p>
                                <p className="font-semibold">{isAr ? selectedService?.name_ar || selectedService?.name_en : selectedService?.name_en}</p>
                                <p className="text-xs text-muted-foreground">{selectedService?.price} OMR</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="p-6 border-t bg-gray-50 flex justify-between mt-auto">
                {step > 1 ? (
                    <Button variant="outline" onClick={handleBack}>
                        <ChevronLeft className="mr-2 h-4 w-4" /> {t('common.back') || 'Back'}
                    </Button>
                ) : (
                    <Button variant="ghost" onClick={onCancel}>{t('common.cancel')}</Button>
                )}

                {step < 3 ? (
                    <Button
                        onClick={handleNext}
                        disabled={(step === 1 && !selectedClient) || (step === 2 && !selectedService)}
                        className="bg-brand-primary hover:bg-brand-primary/90"
                    >
                        {t('common.next') || 'Next'} <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                ) : (
                    <Button
                        onClick={() => createTicketMutation.mutate()}
                        disabled={createTicketMutation.isPending}
                        className="bg-green-600 hover:bg-green-700 text-white"
                    >
                        {createTicketMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {t('common.confirm')}
                    </Button>
                )}
            </div>
        </div>
    );
};
