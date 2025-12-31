// Types matching Supabase 'invoices' and 'payments' tables

export type InvoiceStatus = 'unpaid' | 'paid' | 'cancelled';
export type PaymentMethod = 'cash' | 'card' | 'transfer';

export interface Invoice {
    id: string;
    ticket_id: string;
    client_id: string;
    amount: number;
    status: InvoiceStatus;
    created_at: string;
    due_date?: string;
    // Joins
    profiles?: {
        full_name: string;
    };
    tickets?: {
        id: string;
        ticket_number: string;
        service_id: string;
        service?: {
            name_en: string;
            name_ar: string;
        };
    };
}

export interface Payment {
    id: string;
    invoice_id: string;
    amount: number;
    payment_method: PaymentMethod;
    reference_number?: string;
    recorded_by: string; // user id
    created_at: string;
}
