
// import { supabase } from "@/lib/supabase";
import { NOTIFICATION_TEMPLATES, NOTIFICATION_TEMPLATES_AR } from "../features/notifications/NotificationTemplates";

type NotificationType = 'TICKET_CREATED' | 'TICKET_COMPLETED' | 'STATUS_CHANGE';

interface NotificationParams {
    to: string; // User ID
    type: NotificationType;
    variables: {
        ticketId: string;
        userName: string;
        serviceName: string;
        status?: string;
    };
    language?: 'en' | 'ar';
}

export const sendNotification = async ({ to, type, variables, language = 'en' }: NotificationParams) => {
    // 1. Select Template
    const templates = language === 'ar' ? NOTIFICATION_TEMPLATES_AR : NOTIFICATION_TEMPLATES;
    const template = templates[type];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const subject = template.subject(variables.ticketId.slice(0, 8));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const body = type === 'STATUS_CHANGE'
        ? template.body(variables.userName, variables.status || 'Updated')
        : template.body(variables.userName, variables.serviceName);

    console.log(`[Notification System] Queuing email to User ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${body}`);

    try {
        // PRODUCTION: Call Edge Function
        /*
        const { error } = await supabase.functions.invoke('send-email', {
            body: {
                userId: to,
                subject,
                text: body
            }
        });
        if (error) throw error;
        */

        // MOCK: Just successful log
        return { success: true, mock: true };

    } catch (error) {
        console.error("Failed to send notification:", error);
        return { success: false, error };
    }
};
