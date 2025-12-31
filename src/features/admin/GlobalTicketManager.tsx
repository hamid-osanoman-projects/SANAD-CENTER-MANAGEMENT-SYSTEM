import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search, Filter, Eye, FileText, LayoutGrid, User, Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { TicketDetailsModal } from './TicketDetailsModal';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GlobalTicket = any;

export const GlobalTicketManager: React.FC = () => {
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();
    const isAr = i18n.language === 'ar';
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [branchFilter, setBranchFilter] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Modal State
    const [selectedTicket, setSelectedTicket] = useState<GlobalTicket | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Fetch Tickets
    const { data: tickets, isLoading: isTicketsLoading } = useQuery({
        queryKey: ['global-tickets', statusFilter, branchFilter],
        queryFn: async () => {
            let query = supabase
                .from('tickets')
                .select(`
                    *,
                    service:services(name_en, name_ar),
                    branch:branches(name),
                    client:profiles!client_id(full_name)
                `)
                .order('created_at', { ascending: false });

            if (statusFilter !== 'all') {
                query = query.eq('status', statusFilter);
            }
            if (branchFilter !== 'all') {
                query = query.eq('branch_id', branchFilter);
            }

            const { data, error } = await query;
            if (error) throw error;
            return data as GlobalTicket[];
        }
    });

    // Fetch Branches for Filter
    const { data: branches } = useQuery({
        queryKey: ['branches-list'],
        queryFn: async () => {
            const { data, error } = await supabase.from('branches').select('id, name');
            if (error) throw error;
            return data as { id: string; name: string }[];
        }
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed': return 'bg-green-500 hover:bg-green-600';
            case 'processing': return 'bg-blue-500 hover:bg-blue-600';
            case 'blocked': return 'bg-red-500 hover:bg-red-600';
            default: return 'bg-yellow-500 hover:bg-yellow-600';
        }
    };

    const handleViewTicket = (ticket: GlobalTicket) => {
        setSelectedTicket(ticket);
        setIsModalOpen(true);
    };

    const filteredTickets = tickets?.filter(ticket =>
        ticket.ticket_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.client?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('global_tickets.title')}</h1>
                    <p className="text-muted-foreground">{t('global_tickets.desc')}</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4 items-center bg-white dark:bg-gray-800 p-4 rounded-lg border shadow-sm">
                <div className="relative w-full md:w-64">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t('global_tickets.search_placeholder')}
                        className="pl-8"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
                    <Select value={branchFilter} onValueChange={setBranchFilter}>
                        <SelectTrigger className="w-[180px]">
                            <Filter className="w-4 h-4 mr-2" />
                            <SelectValue placeholder={t('global_tickets.filter_branch')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t('global_tickets.all_branches')}</SelectItem>
                            {branches?.map(branch => (
                                <SelectItem key={branch.id} value={branch.id}>
                                    {branch.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[150px]">
                            <SelectValue placeholder={t('global_tickets.table.status')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t('global_tickets.all_statuses')}</SelectItem>
                            <SelectItem value="pending">{t('common.status.pending')}</SelectItem>
                            <SelectItem value="processing">{t('common.status.processing')}</SelectItem>
                            <SelectItem value="completed">{t('common.status.completed')}</SelectItem>
                            <SelectItem value="cancelled">{t('common.status.cancelled')}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Data Table */}
            <div className="rounded-md border bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-gray-50 dark:bg-gray-800">
                                <TableHead className="w-[120px] font-semibold">
                                    <div className="flex items-center gap-2"><LayoutGrid className="w-4 h-4" /> {t('global_tickets.table.ticket_id')}</div>
                                </TableHead>
                                <TableHead className="min-w-[150px] font-semibold">
                                    <div className="flex items-center gap-2"><FileText className="w-4 h-4" /> {t('global_tickets.table.service')}</div>
                                </TableHead>
                                <TableHead className="hidden md:table-cell font-semibold">
                                    <div className="flex items-center gap-2"><Building2 className="w-4 h-4" /> {t('global_tickets.table.branch')}</div>
                                </TableHead>
                                <TableHead className="min-w-[150px] font-semibold">
                                    <div className="flex items-center gap-2"><User className="w-4 h-4" /> {t('global_tickets.table.client')}</div>
                                </TableHead>
                                <TableHead className="font-semibold">{t('global_tickets.table.status')}</TableHead>
                                <TableHead className="text-right font-semibold">{t('global_tickets.table.actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isTicketsLoading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">{t('global_tickets.table.loading')}</TableCell>
                                </TableRow>
                            ) : filteredTickets?.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">{t('global_tickets.table.no_tickets')}</TableCell>
                                </TableRow>
                            ) : (
                                filteredTickets?.map((ticket) => (
                                    <TableRow key={ticket.id} className="hover:bg-gray-50/50">
                                        <TableCell className="font-mono font-medium">{ticket.ticket_number || ticket.id.slice(0, 8)}</TableCell>
                                        <TableCell className="font-medium text-brand-primary">{isAr ? ticket.service?.name_ar : ticket.service?.name_en}</TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            <Badge variant="outline" className="font-normal">{ticket.branch?.name}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium">{ticket.client?.full_name || 'Unknown'}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={`capitalize shadow-none ${getStatusColor(ticket.status)}`}>
                                                {t(`common.status.${ticket.status}`) || ticket.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="hover:bg-brand-primary/10 hover:text-brand-primary"
                                                onClick={() => handleViewTicket(ticket)}
                                            >
                                                <Eye className="w-4 h-4 mr-1" /> {t('global_tickets.table.view')}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            <TicketDetailsModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                ticket={selectedTicket}
            />
        </div>
    );
};
