import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Download, Printer } from 'lucide-react';
import type { Invoice } from './types';
import { generateInvoicePDF } from '@/utils/pdfGenerator';

interface InvoiceDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    invoice: Invoice | null;
}

export const InvoiceDetailsModal: React.FC<InvoiceDetailsModalProps> = ({ isOpen, onClose, invoice }) => {
    if (!invoice) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex justify-between items-center">
                        <span>Invoice Details</span>
                        <Badge variant={invoice.status === 'paid' ? 'default' : 'destructive'} className={invoice.status === 'paid' ? 'bg-green-600' : ''}>
                            {invoice.status.toUpperCase()}
                        </Badge>
                    </DialogTitle>
                    <DialogDescription>
                        Invoice ID: {invoice.id.slice(0, 8)}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Date:</span>
                        <span className="font-medium">{format(new Date(invoice.created_at), 'PPP')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Client:</span>
                        <span className="font-medium">{invoice.profiles?.full_name || 'Unknown'}</span>
                    </div>
                    {invoice.ticket_id && (
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Ticket Reference:</span>
                            <span className="font-mono">{invoice.tickets?.id?.slice(0, 8) || 'N/A'}</span>
                        </div>
                    )}

                    <div className="h-[1px] bg-gray-200 dark:bg-gray-700 my-4" />

                    <div className="flex justify-between items-center">
                        <span className="font-semibold">Total Amount</span>
                        <span className="text-xl font-bold">{invoice.amount.toFixed(3)} OMR</span>
                    </div>
                </div>

                <DialogFooter className="flex-col sm:flex-row gap-2">
                    <Button variant="outline" className="w-full sm:w-auto" onClick={() => window.print()}>
                        <Printer className="w-4 h-4 mr-2" /> Print
                    </Button>
                    <Button className="w-full sm:w-auto" onClick={() => generateInvoicePDF(invoice)}>
                        <Download className="w-4 h-4 mr-2" /> Download PDF
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
