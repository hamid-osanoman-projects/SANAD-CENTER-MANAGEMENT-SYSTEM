
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, User, FileText, CheckCircle2, ChevronRight, ChevronLeft, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import type { Database } from '@/types/supabase';
import { useNotifications } from '@/features/notifications';

type Profile = Database['public']['Tables']['profiles']['Row'];
type Service = Database['public']['Tables']['services']['Row'];

export const CreateTicketPage: React.FC = () => {
    const { toast } = useToast();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { sendNotification } = useNotifications();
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
            // 1. Get current employee's branch
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            // Explicit cast to avoid type inference issues
            const { data: profileData } = await supabase.from('profiles').select('branch_id').eq('id', user.id).single();
            const profile = profileData as { branch_id: string } | null;

            if (!profile?.branch_id) throw new Error("Employee has no branch assigned");

            if (!selectedClient || !selectedService) throw new Error("Missing selection");

            // 2. Insert Ticket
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
            toast({ title: "Ticket Created", description: "Successfully raised new ticket." });

            // Send Notification
            if (selectedClient && selectedService) {
                sendNotification({
                    userId: selectedClient.id,
                    type: 'info',
                    title: 'Ticket Created',
                    message: `A new ticket #${data.ticket_number} has been created for ${selectedService.name_en}.`,
                    link: `/client/tickets/${data.id}`
                });
            }

            queryClient.invalidateQueries({ queryKey: ['employee-tickets'] });
            navigate(`/employee/tickets/${data.id}`);
        },
        onError: (error: Error) => {
            toast({
                title: "Creation Failed",
                description: error.message || "Could not create ticket. Check permissions.",
                variant: "destructive"
            });
        }
    });

    // Filtering Clients
    const filteredClients = clients?.filter(c =>
        c.full_name?.toLowerCase().includes(clientSearch.toLowerCase())
    );

    const handleNext = () => setStep(prev => prev + 1);
    const handleBack = () => setStep(prev => prev - 1);

    return (
        <div className="max-w-4xl mx-auto py-8 px-4 space-y-8">
            <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold">Raise New Ticket</h1>
                <p className="text-muted-foreground">Follow the steps to generate a service request for a client.</p>
            </div>

            {/* Stepper Indicator */}
            <div className="flex justify-center items-center gap-4 text-sm font-medium">
                <div className={`flex items-center gap-2 ${step >= 1 ? 'text-brand-primary' : 'text-gray-400'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 1 ? 'border-brand-primary bg-brand-primary/10' : 'border-gray-300'}`}>1</div>
                    Select Client
                </div>
                <div className="w-8 h-[2px] bg-gray-200" />
                <div className={`flex items-center gap-2 ${step >= 2 ? 'text-brand-primary' : 'text-gray-400'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 2 ? 'border-brand-primary bg-brand-primary/10' : 'border-gray-300'}`}>2</div>
                    Select Service
                </div>
                <div className="w-8 h-[2px] bg-gray-200" />
                <div className={`flex items-center gap-2 ${step >= 3 ? 'text-brand-primary' : 'text-gray-400'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 3 ? 'border-brand-primary bg-brand-primary/10' : 'border-gray-300'}`}>3</div>
                    Review
                </div>
            </div>

            {/* Steps Content */}
            <Card className="min-h-[400px] flex flex-col">
                <CardHeader>
                    <CardTitle>
                        {step === 1 && "Start by identifying the client"}
                        {step === 2 && "Which service do they need?"}
                        {step === 3 && "Confirm Details"}
                    </CardTitle>
                    <CardDescription>
                        {step === 1 && "Search for registered clients."}
                        {step === 2 && "Choose from the center's catalog."}
                        {step === 3 && "Review the information before submitting."}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto">

                    {/* STEP 1: Client Selection */}
                    {step === 1 && (
                        <div className="space-y-4">
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search Client Name..."
                                    className="pl-8"
                                    value={clientSearch}
                                    onChange={(e) => setClientSearch(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {filteredClients?.slice(0, 10).map(client => (
                                    <div
                                        key={client.id}
                                        onClick={() => setSelectedClient(client)}
                                        className={`p-3 rounded-md border cursor-pointer hover:bg-gray-50 flex items-center gap-3 transition-colors ${selectedClient?.id === client.id ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary' : ''}`}
                                    >
                                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold">
                                            {client.full_name?.charAt(0) || 'U'}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm">{client.full_name}</p>
                                            <p className="text-xs text-muted-foreground">ID: {client.id.slice(0, 8)}</p>
                                        </div>
                                        {selectedClient?.id === client.id && <CheckCircle2 className="ml-auto w-5 h-5 text-brand-primary" />}
                                    </div>
                                ))}
                                {filteredClients?.length === 0 && <p className="text-center text-gray-500 py-4 col-span-2">No clients found.</p>}
                            </div>
                        </div>
                    )}

                    {/* STEP 2: Service Selection */}
                    {step === 2 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {services?.map(service => (
                                <div
                                    key={service.id}
                                    onClick={() => setSelectedService(service)}
                                    className={`p-4 rounded-lg border cursor-pointer hover:shadow-sm transition-all flex flex-col items-start gap-2 ${selectedService?.id === service.id ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary' : ''}`}
                                >
                                    <div className="flex justify-between w-full">
                                        <span className="font-semibold">{service.name_en}</span>
                                        {selectedService?.id === service.id && <CheckCircle2 className="w-5 h-5 text-brand-primary" />}
                                    </div>
                                    <span className="text-sm text-muted-foreground">{service.price} OMR</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* STEP 3: Review */}
                    {step === 3 && (
                        <div className="space-y-6 max-w-md mx-auto py-4">
                            <div className="space-y-2">
                                <Label className="text-muted-foreground">Selected Client</Label>
                                <div className="p-4 border rounded-md flex items-center gap-4 bg-gray-50">
                                    <User className="w-6 h-6 text-gray-500" />
                                    <div>
                                        <p className="font-semibold text-lg">{selectedClient?.full_name}</p>
                                        <p className="text-sm text-gray-500">{selectedClient?.id}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-muted-foreground">Selected Service</Label>
                                <div className="p-4 border rounded-md flex items-center gap-4 bg-gray-50">
                                    <FileText className="w-6 h-6 text-gray-500" />
                                    <div>
                                        <p className="font-semibold text-lg">{selectedService?.name_en}</p>
                                        <p className="text-sm text-gray-500">{selectedService?.price} OMR</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                </CardContent>
                <CardFooter className="flex justify-between pt-6 border-t mt-auto">
                    <Button variant="ghost" onClick={handleBack} disabled={step === 1}>
                        <ChevronLeft className="mr-2 h-4 w-4" /> Back
                    </Button>

                    {step < 3 ? (
                        <Button
                            onClick={handleNext}
                            disabled={(step === 1 && !selectedClient) || (step === 2 && !selectedService)}
                        >
                            Next <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                    ) : (
                        <Button
                            onClick={() => createTicketMutation.mutate()}
                            disabled={createTicketMutation.isPending}
                        >
                            {createTicketMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Ticket
                        </Button>
                    )}
                </CardFooter>
            </Card>
        </div>
    );
};
