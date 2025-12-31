import { forwardRef } from 'react';

// Reuse the Invoice type or import it
export type InvoiceData = {
    id: string;
    invoice_number: string;
    amount: number;
    tax_amount?: number;
    discount_amount?: number;
    notes?: string;
    status: 'paid' | 'unpaid' | 'cancelled';
    created_at: string;
    due_date?: string;
    ticket?: {
        services?: { name_en: string; name_ar: string; } // Service Name
    };
    client?: {
        full_name: string;
        phone?: string;
    };
    branch?: {
        name: string;
        location?: string;
        // logo?: string; // Future
    };
};

interface InvoiceTemplateProps {
    invoice: InvoiceData;
}

export const InvoiceTemplate = forwardRef<HTMLDivElement, InvoiceTemplateProps>(({ invoice }, ref) => {
    const subtotal = Number(invoice.amount) || 0;
    const tax = Number(invoice.tax_amount) || 0;
    const discount = Number(invoice.discount_amount) || 0;
    const total = subtotal + tax - discount;

    return (
        <div ref={ref} className="bg-white p-8 max-w-4xl mx-auto text-gray-900 print:p-0 print:max-w-none print:shadow-none font-sans">
            {/* Header */}
            <div className="flex justify-between items-start border-b pb-8 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 uppercase tracking-wide">Invoice</h1>
                    <div className="mt-2 text-gray-500">
                        <p className="font-semibold text-gray-700">{invoice.branch?.name || "SANAD CENTER"}</p>
                        <p>{invoice.branch?.location || "Oman"}</p>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-gray-500 mb-1">Invoice #</div>
                    <div className="text-2xl font-bold text-gray-900 mb-4">{invoice.invoice_number?.toUpperCase() || "INV-001"}</div>

                    <div className="text-sm text-gray-500">
                        <div>Date: <span className="text-gray-900 font-medium">{new Date(invoice.created_at).toLocaleDateString()}</span></div>
                        {invoice.due_date && <div>Due Date: <span className="text-gray-900 font-medium">{new Date(invoice.due_date).toLocaleDateString()}</span></div>}
                    </div>
                </div>
            </div>

            {/* Bill To */}
            <div className="mb-8">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Bill To</h3>
                <div className="text-lg font-bold text-gray-900">{invoice.client?.full_name || "Guest Client"}</div>
                {/* <div className="text-gray-500">Client ID: {invoice.client?.id?.slice(0,8)}...</div> */}
            </div>

            {/* Line Items Table */}
            <div className="mb-8">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b-2 border-gray-100">
                            <th className="py-3 text-sm font-bold text-gray-500 uppercase tracking-wider">Description</th>
                            <th className="py-3 text-sm font-bold text-gray-500 uppercase tracking-wider text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {/* Main Service Item */}
                        <tr>
                            <td className="py-4">
                                <div className="font-medium text-gray-900">{invoice.ticket?.services?.name_en || "Service Charge"}</div>
                                {/* <div className="text-sm text-gray-500">Service Ticket Ref: {invoice.ticket?.id?.slice(0,8)}</div> */}
                            </td>
                            <td className="py-4 text-right font-medium">{subtotal.toFixed(3)} OMR</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end border-t pt-8">
                <div className="w-64 space-y-3">
                    <div className="flex justify-between text-gray-500">
                        <span>Subtotal</span>
                        <span>{subtotal.toFixed(3)} OMR</span>
                    </div>
                    {discount > 0 && (
                        <div className="flex justify-between text-green-600">
                            <span>Discount</span>
                            <span>-{discount.toFixed(3)} OMR</span>
                        </div>
                    )}
                    {tax > 0 && (
                        <div className="flex justify-between text-gray-500">
                            <span>Tax (VAT)</span>
                            <span>+{tax.toFixed(3)} OMR</span>
                        </div>
                    )}
                    <div className="flex justify-between text-xl font-bold text-gray-900 border-t border-gray-200 pt-3 mt-3">
                        <span>Total</span>
                        <span>{total.toFixed(3)} OMR</span>
                    </div>
                </div>
            </div>

            {/* Notes */}
            {invoice.notes && (
                <div className="mt-12 bg-gray-50 p-4 rounded-lg border border-gray-100">
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Notes</h4>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{invoice.notes}</p>
                </div>
            )}

            {/* Footer */}
            <div className="mt-16 text-center text-sm text-gray-400">
                <p>Thank you for your business!</p>
                <div className="mt-2 text-xs">Generated by SANAD System</div>
            </div>

            {/* Print Status Badge - Visible only on screen/modal, hidden in print if desired, but actually we want status on invoice usually */}
            {/* <div className="absolute top-8 right-8 print:hidden">
                 <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>{invoice.status.toUpperCase()}</Badge>
            </div> */}
        </div>
    );
});

InvoiceTemplate.displayName = 'InvoiceTemplate';
