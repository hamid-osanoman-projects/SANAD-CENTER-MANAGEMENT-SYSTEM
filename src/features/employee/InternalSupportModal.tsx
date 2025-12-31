import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, MessageSquareWarning } from 'lucide-react';

interface InternalSupportModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const InternalSupportModal: React.FC<InternalSupportModalProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation();
    const { profile } = useAuth();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [priority, setPriority] = useState('normal');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const { error } = await (supabase
                .from('support_requests') as any)
                .insert({
                    requester_id: profile?.id,
                    subject,
                    message,
                    priority,
                    status: 'open'
                });

            if (error) throw error;

            // Notify Admins
            // We attempt to fetch super_admins. Note: RLS might hide them from employees.
            // If that happens, no notification is sent (acceptable for now, or use DB trigger).
            const { data: admins } = await (supabase.from('profiles') as any)
                .select('id')
                .eq('role', 'super_admin');

            if (admins && admins.length > 0) {
                const notifications = admins.map((admin: any) => ({
                    user_id: admin.id,
                    type: 'info', // Changed from 'support_new' to 'info' to avoid constraint errors
                    title: 'New Support Request',
                    message: `New support request from ${profile?.full_name}: ${subject}`,
                    link: '/admin/support'
                }));

                if (notifications.length > 0) {
                    // Fire and forget notification to avoid blocking
                    (supabase.from('notifications') as any).insert(notifications).then(({ error }: any) => {
                        if (error) console.error("Failed to notify admins", error);
                    });
                }
            }

            toast({
                title: t('employees.support_modal.success_title'),
                description: t('employees.support_modal.success_desc'),
            });
            onClose();
            setSubject('');
            setMessage('');
            setPriority('normal');
        } catch (error: any) {
            toast({
                title: t('employees.support_modal.error_title'),
                description: error.message,
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <MessageSquareWarning className="h-5 w-5 text-orange-500" />
                        {t('employees.support_modal.title')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('employees.support_modal.desc')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>{t('employees.support_modal.subject')}</Label>
                        <Input
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder={t('employees.support_modal.subject_placeholder')}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>{t('employees.support_modal.priority')}</Label>
                        <Select value={priority} onValueChange={setPriority}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">{t('employees.support_modal.priority_options.low')}</SelectItem>
                                <SelectItem value="normal">{t('employees.support_modal.priority_options.normal')}</SelectItem>
                                <SelectItem value="high">{t('employees.support_modal.priority_options.high')}</SelectItem>
                                <SelectItem value="urgent">{t('employees.support_modal.priority_options.urgent')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>{t('employees.support_modal.message')}</Label>
                        <Textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder={t('employees.support_modal.message_placeholder')}
                            rows={4}
                            required
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>{t('employees.support_modal.cancel')}</Button>
                        <Button type="submit" disabled={isLoading} className="bg-orange-600 hover:bg-orange-700">
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {t('employees.support_modal.send')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
