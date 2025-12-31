import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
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
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    CheckCircle2,
    Clock,
    FileText,
    Loader2,
    PlayCircle,
    Info,
    LayoutList,
    ArrowRight
} from 'lucide-react';
import type { Database } from '@/types/supabase';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { AuthModal } from '@/features/auth/AuthModal';

type Service = Database['public']['Tables']['services']['Row'];

export const ServiceCatalog: React.FC = () => {
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';
    const { user, profile } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();

    const [selectedService, setSelectedService] = useState<Service | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [applyingId, setApplyingId] = useState<string | null>(null);

    const { data: services, isLoading, error } = useQuery({
        queryKey: ['public-services'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('services')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as Service[];
        }
    });

    const createTicketMutation = useMutation({
        mutationFn: async (serviceId: string) => {
            // Get current user robustly (state might be stale during login transition)
            let session = (await supabase.auth.getSession()).data.session;

            // Tiny retry if session is missing but we're in the middle of an auth event
            if (!session) {
                await new Promise(resolve => setTimeout(resolve, 500));
                session = (await supabase.auth.getSession()).data.session;
            }

            const currentUserId = session?.user?.id || user?.id;
            if (!currentUserId) throw new Error("User not authenticated");

            // 1. Determine Branch
            let branchId = profile?.branch_id;

            if (!branchId) {
                const { data: branchData } = await (supabase.from('branches').select('id').limit(1) as any);
                branchId = branchData?.[0]?.id;
            }

            if (!branchId) throw new Error("No branches available to handle this request.");

            // 2. Create Ticket
            const { data, error } = await supabase.from('tickets').insert({
                client_id: currentUserId,
                service_id: serviceId,
                branch_id: branchId,
                status: 'pending' as any,
                current_step_index: 0
            } as any).select().single() as any;

            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            toast({
                title: t('service_catalog.success_title'),
                description: t('service_catalog.success_desc'),
            });
            // Redirect to client dashboard as requested
            navigate('/client/dashboard');
        },
        onError: (err: any) => {
            console.error("Ticket creation failed:", err);
            toast({
                title: t('service_catalog.error_title'),
                description: t('service_catalog.error_desc'),
                variant: "destructive"
            });
        },
        onSettled: () => {
            setApplyingId(null);
            setIsDetailsOpen(false);
        }
    });

    const handleApply = (serviceId: string) => {
        if (!user) {
            sessionStorage.setItem('pending_service_id', serviceId);
            setIsAuthOpen(true);
            return;
        }

        setApplyingId(serviceId);
        createTicketMutation.mutate(serviceId);
    };

    const handleAuthSuccess = () => {
        setIsAuthOpen(false);
        const pendingServiceId = sessionStorage.getItem('pending_service_id');
        if (pendingServiceId) {
            setApplyingId(pendingServiceId);
            createTicketMutation.mutate(pendingServiceId);
            sessionStorage.removeItem('pending_service_id');
        }
    };

    const openServiceDetails = (service: Service) => {
        setSelectedService(service);
        setIsDetailsOpen(true);
    };

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-64 bg-gray-100 rounded-lg animate-pulse" />
                ))}
            </div>
        );
    }

    if (error) {
        return <div className="p-8 text-center text-red-500">{t('service_catalog.error_desc')}</div>;
    }

    return (
        <div className="container mx-auto py-12 px-4">
            <div className="text-center mb-16">
                <Badge className="mb-4 px-4 py-1.5 text-sm rounded-full bg-brand-primary/10 text-brand-primary border-brand-primary/20 hover:bg-brand-primary/20 transition-colors">
                    <Info className="w-4 h-4 mr-2" />
                    {t('nav.portal_name')}
                </Badge>
                <h1 className="text-5xl font-extrabold tracking-tight text-brand-primary mb-6 drop-shadow-sm">
                    {t('service_catalog.title')}
                </h1>
                <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
                    {t('service_catalog.desc')}
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {services?.map((service) => {
                    const steps = (service.steps as any[]) || [];
                    const docs = (service.required_docs as any[]) || [];

                    return (
                        <Card
                            key={service.id}
                            className="group flex flex-col h-full hover:shadow-2xl transition-all duration-500 border-none bg-white dark:bg-gray-900 overflow-hidden ring-1 ring-gray-100 dark:ring-gray-800 hover:ring-brand-primary/30 cursor-pointer"
                            onClick={() => openServiceDetails(service)}
                        >
                            <div className="h-2 bg-brand-primary w-0 group-hover:w-full transition-all duration-500" />
                            <CardHeader className="pt-8">
                                <div className="flex justify-between items-start gap-4">
                                    <div className="space-y-2">
                                        <CardTitle className="text-2xl font-bold group-hover:text-brand-primary transition-colors">
                                            {isAr ? service.name_ar : service.name_en}
                                        </CardTitle>
                                        <CardDescription className="flex items-center gap-1.5 text-sm font-medium">
                                            <Clock className="w-4 h-4 text-brand-primary" />
                                            {steps.length > 0 ? `${steps.length} ${t('service_catalog.steps')} ` : t('service_catalog.fast_track')}
                                        </CardDescription>
                                    </div>
                                    <div className="bg-brand-primary/5 px-4 py-2 rounded-2xl border border-brand-primary/10">
                                        <span className="text-xl font-black text-brand-primary">
                                            {service.price > 0 ? `${service.price.toFixed(3)}` : t('service_catalog.free')}
                                        </span>
                                        {service.price > 0 && <span className="text-[10px] block text-center font-bold text-gray-400 uppercase tracking-tighter">OMR</span>}
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-1 pb-8">
                                <div className="space-y-6">
                                    {docs.length > 0 && (
                                        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                                            <h4 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                                                <FileText className="w-3.5 h-3.5" />
                                                {t('service_catalog.required_docs')}
                                            </h4>
                                            <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-2">
                                                {docs.slice(0, 2).map((doc: any, idx: number) => (
                                                    <li key={idx} className="flex items-center gap-2 truncate">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-brand-primary/40" />
                                                        {doc.name}
                                                    </li>
                                                ))}
                                                {docs.length > 2 && (
                                                    <li className="text-xs text-brand-primary font-bold pl-3.5 mt-1">
                                                        +{docs.length - 2} {t('service_catalog.more')}...
                                                    </li>
                                                )}
                                            </ul>
                                        </div>
                                    )}

                                    <div className="flex gap-2 flex-wrap pt-2">
                                        <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider bg-green-50 text-green-700 border-green-200 py-1">
                                            <CheckCircle2 className="w-3 h-3 mr-1" />
                                            {t('service_catalog.online_available')}
                                        </Badge>
                                        {steps.length === 0 && (
                                            <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border-blue-200 py-1">
                                                <PlayCircle className="w-3 h-3 mr-1" />
                                                {t('service_catalog.fast_track')}
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="pt-0 pb-8">
                                <Button
                                    variant="ghost"
                                    className="w-full justify-between items-center group/btn hover:bg-brand-primary hover:text-white rounded-xl h-12 transition-all duration-300 font-bold"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        openServiceDetails(service);
                                    }}
                                >
                                    <span>{t('client_dashboard.view_details')}</span>
                                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                                </Button>
                            </CardFooter>
                        </Card>
                    );
                })}
            </div>

            {/* Auth Bridge Modal */}
            <AuthModal
                isOpen={isAuthOpen}
                onOpenChange={setIsAuthOpen}
                onSuccess={handleAuthSuccess}
                defaultTab="register"
            />

            {/* Service Details Modal */}
            <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-0 border-none shadow-2xl overflow-hidden ring-1 ring-black/5">
                    {selectedService && (
                        <>
                            <div className="h-32 bg-gradient-to-br from-brand-primary to-brand-primary/80 relative overflow-hidden">
                                <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />
                                <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
                                <div className="absolute top-6 left-8">
                                    <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-md mb-2">
                                        {selectedService.price > 0 ? `${selectedService.price.toFixed(3)} OMR` : t('service_catalog.free')}
                                    </Badge>
                                    <DialogTitle className="text-3xl font-black text-white drop-shadow-md">
                                        {isAr ? selectedService.name_ar : selectedService.name_en}
                                    </DialogTitle>
                                    <DialogDescription className="sr-only">
                                        {t('service_catalog.view_details')} - {isAr ? selectedService.name_ar : selectedService.name_en}
                                    </DialogDescription>
                                </div>
                            </div>

                            <div className="p-8">
                                <div className="space-y-8">
                                    {/* Workflow Steps */}
                                    <div>
                                        <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-6 flex items-center gap-2">
                                            <LayoutList className="w-4 h-4 text-brand-primary" />
                                            {t('service_catalog.steps')}
                                        </h3>
                                        <div className="space-y-6">
                                            {((selectedService.steps as any[]) || []).length > 0 ? (
                                                ((selectedService.steps as any[]) || []).map((step, idx) => (
                                                    <div key={idx} className="flex gap-4 group">
                                                        <div className="flex flex-col items-center">
                                                            <div className="w-8 h-8 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-sm group-hover:bg-brand-primary group-hover:text-white transition-colors duration-300 ring-4 ring-brand-primary/5">
                                                                {idx + 1}
                                                            </div>
                                                            {idx < ((selectedService.steps as any[]).length - 1) && (
                                                                <div className="w-0.5 flex-1 bg-gray-100 my-2" />
                                                            )}
                                                        </div>
                                                        <div className="pb-2">
                                                            <h4 className="font-bold text-gray-900 dark:text-gray-100 mb-1 group-hover:text-brand-primary transition-colors">
                                                                {step.title}
                                                            </h4>
                                                            {step.description && (
                                                                <p className="text-sm text-gray-500 leading-relaxed max-w-md">
                                                                    {step.description}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex gap-3 text-blue-700">
                                                    <PlayCircle className="w-5 h-5 flex-shrink-0" />
                                                    <p className="text-sm font-medium">{t('service_catalog.fast_track')} - No complex steps required.</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Required Documents */}
                                    <div>
                                        <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
                                            <FileText className="w-4 h-4 text-brand-primary" />
                                            {t('service_catalog.required_docs')}
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {((selectedService.required_docs as any[]) || []).map((doc, idx) => (
                                                <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-brand-primary/30 transition-colors">
                                                    <div className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 flex items-center justify-center shadow-sm">
                                                        <FileText className="w-4 h-4 text-gray-400" />
                                                    </div>
                                                    <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{doc.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <DialogFooter className="mt-12 sm:justify-start">
                                    <Button
                                        size="lg"
                                        className="w-full sm:w-auto px-12 py-7 rounded-2xl text-lg font-black shadow-xl shadow-brand-primary/20 hover:shadow-2xl transition-all duration-300"
                                        onClick={() => handleApply(selectedService.id)}
                                        disabled={!!applyingId}
                                    >
                                        {applyingId === selectedService.id ? (
                                            <>
                                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                                {t('service_catalog.applying')}
                                            </>
                                        ) : (
                                            <>
                                                <PlayCircle className="mr-2 h-5 w-5" />
                                                {t('service_catalog.apply_now')}
                                            </>
                                        )}
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        onClick={() => setIsDetailsOpen(false)}
                                        className="sm:ml-2 rounded-2xl py-7 font-bold text-gray-400 hover:text-gray-900"
                                    >
                                        {t('common.close')}
                                    </Button>
                                </DialogFooter>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {services?.length === 0 && (
                <div className="text-center py-32 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border-2 border-dashed border-gray-100 dark:border-gray-800 mt-12">
                    <LayoutList className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                    <p className="text-xl font-bold text-gray-400">{t('service_catalog.no_services')}</p>
                </div>
            )}
        </div>
    );
};
