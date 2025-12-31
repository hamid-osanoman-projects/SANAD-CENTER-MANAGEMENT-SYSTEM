
export const NOTIFICATION_TEMPLATES = {
    TICKET_CREATED: {
        subject: (id: string) => `Ticket #${id} Created - Asas Services`,
        body: (name: string, service: string) =>
            `Dear ${name},\n\nYour application for "${service}" has been successfully created. We will review it shortly.\n\nYou can track the status in your client portal.\n\nBest regards,\nAsas Services Team`
    },
    TICKET_COMPLETED: {
        subject: (id: string) => `Ticket #${id} Completed - Asas Services`,
        body: (name: string, service: string) =>
            `Dear ${name},\n\nGood news! Your application for "${service}" has been marked as COMPLETED.\n\nPlease log in to your portal to view any final documents or instructions.\n\nThank you for choosing Asas Services.`
    },
    STATUS_CHANGE: {
        subject: (id: string) => `Update on Ticket #${id}`,
        body: (name: string, status: string) =>
            `Dear ${name},\n\nThe status of your application has changed to: ${status.toUpperCase()}.\n\nVisit your dashboard for more details.`
    }
};

export const NOTIFICATION_TEMPLATES_AR = {
    TICKET_CREATED: {
        subject: (id: string) => `تم إنشاء الطلب #${id} - خدمات أساس`,
        body: (name: string, service: string) =>
            `مرحباً ${name}،\n\nتم استلام طلبك لخدمة "${service}" بنجاح. سيقوم فريقنا بمراجعته قريباً.\n\nيمكنك متابعة حالة الطلب عبر بوابة العملاء.\n\nمع تحيات،\nفريق خدمات أساس`
    },
    TICKET_COMPLETED: {
        subject: (id: string) => `اكتمل الطلب #${id} - خدمات أساس`,
        body: (name: string, service: string) =>
            `مرحباً ${name}،\n\nأخبار سارة! تم إكمال طلبك لخدمة "${service}".\n\nيرجى الدخول إلى البوابة للاطلاع على المستندات النهائية أو التعليمات.\n\nشكراً لاختياركم خدمات أساس.`
    },
    STATUS_CHANGE: {
        subject: (id: string) => `تحديث بخصوص الطلب #${id}`,
        body: (name: string, status: string) =>
            `مرحباً ${name}،\n\nتم تغيير حالة طلبك إلى: ${status === 'processing' ? 'قيد المعالجة' : status === 'blocked' ? 'محظور/مطلوب إجراء' : status}.\n\nيرجى زيارة لوحة التحكم للمزيد من التفاصيل.`
    }
};
