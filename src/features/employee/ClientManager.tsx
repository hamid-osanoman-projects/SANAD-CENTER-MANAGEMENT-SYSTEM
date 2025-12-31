
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from '@/components/ui/button';
import { Search, UserPlus, Phone, FileText } from 'lucide-react';
import type { Database } from '@/types/supabase';
import { ClientHistoryModal } from './ClientHistoryModal';
import { CreateClientModal } from './CreateClientModal';

type Profile = Database['public']['Tables']['profiles']['Row'];

export const ClientManager: React.FC = () => {
    const { t } = useTranslation();
    const [searchQuery, setSearchQuery] = useState('');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedClient, setSelectedClient] = useState<Profile | null>(null);

    // Invalidate query helper
    const queryClient = useQueryClient(); // Need to import this or just use refetch from useQuery return if I destructure it.
    // Actually better to use refetch for simplicity.
    const { data: clients, isLoading, refetch } = useQuery({
        queryKey: ['clients-list'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'client')
                .order('full_name', { ascending: true });

            if (error) throw error;
            return data as Profile[];
        }
    });

    const filteredClients = clients?.filter(client =>
        client.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (client as any).phone_number?.includes(searchQuery) // Assuming phone_number might exist in extended profile or meta
    );

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('admin_clients.title')}</h1>
                    <p className="text-muted-foreground">{t('admin_clients.desc')}</p>
                </div>
                <Button onClick={() => setIsCreateModalOpen(true)}>
                    <UserPlus className="mr-2 h-4 w-4" /> {t('admin_clients.add_new')}
                </Button>
            </div>

            {/* Search */}
            <div className="relative w-full md:w-96">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder={t('admin_clients.search_placeholder')}
                    className="pl-8"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            {/* Data Table */}
            <div className="rounded-md border bg-white dark:bg-gray-900 shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('admin_clients.table.full_name')}</TableHead>
                            <TableHead>{t('admin_clients.table.contact_info')}</TableHead>
                            <TableHead>{t('admin_clients.table.joined_date')}</TableHead>
                            <TableHead className="text-right">{t('admin_clients.table.actions')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8">{t('admin_clients.table.loading')}</TableCell>
                            </TableRow>
                        ) : filteredClients?.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">{t('admin_clients.table.no_clients')}</TableCell>
                            </TableRow>
                        ) : (
                            filteredClients?.map((client) => (
                                <TableRow key={client.id}>
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-2">
                                            <div className="h-8 w-8 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold">
                                                {client.full_name?.charAt(0).toUpperCase()}
                                            </div>
                                            {client.full_name}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="space-y-1 text-sm">
                                            <div className="flex items-center text-muted-foreground">
                                                <span className="text-xs italic">{t('admin_clients.table.email_hidden')}</span>
                                            </div>
                                            {/* Placeholder for phone if it existed in schema */}
                                            <div className="flex items-center text-muted-foreground">
                                                <Phone className="h-3 w-3 mr-2" /> --
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {new Date(client.created_at).toLocaleDateString()}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setSelectedClient(client)}
                                        >
                                            <FileText className="w-4 h-4 mr-1" /> {t('admin_clients.table.history')}
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            <CreateClientModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={() => refetch()}
            />

            {/* History Modal */}
            {selectedClient && (
                <ClientHistoryModal
                    client={selectedClient}
                    isOpen={!!selectedClient}
                    onClose={() => setSelectedClient(null)}
                />
            )}
        </div>
    );
};
