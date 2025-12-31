import React from 'react';
import type { Notification } from './types';
import { cn } from '@/lib/utils';
import { CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

import { X } from 'lucide-react';

interface NotificationItemProps {
    notification: Notification;
    onRead: (id: string) => void;
    onClick?: (notification: Notification) => void;
    onDelete: (id: string) => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({ notification, onRead, onClick, onDelete }) => {

    const getIcon = () => {
        switch (notification.type) {
            case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />;
            case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
            case 'error': return <XCircle className="h-4 w-4 text-red-500" />;
            default: return <Info className="h-4 w-4 text-blue-500" />;
        }
    };

    const handleClick = () => {
        if (!notification.is_read) {
            onRead(notification.id);
        }
        if (onClick) {
            onClick(notification);
        }
    };

    return (
        <div
            className={cn(
                "group relative flex items-start gap-3 p-3 border-b hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors pr-8",
                !notification.is_read && "bg-blue-50/50 dark:bg-blue-900/10"
            )}
            onClick={handleClick}
        >
            <div className="mt-1 flex-shrink-0">
                {getIcon()}
            </div>
            <div className="flex-1 space-y-1 min-w-0">
                <div className="flex justify-between items-start">
                    <p className={cn("text-sm font-medium leading-none truncate pr-2", !notification.is_read && "text-brand-primary")}>
                        {notification.title}
                    </p>
                    {!notification.is_read && (
                        <div className="h-2 w-2 rounded-full bg-brand-primary flex-shrink-0" />
                    )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">
                    {notification.message}
                </p>
                <p className="text-[10px] text-gray-400">
                    {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                </p>
            </div>

            {/* Close / Delete Button */}
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete(notification.id);
                }}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 rounded-full dark:hover:bg-gray-700"
                title="Remove notification"
            >
                <X className="h-3 w-3 text-gray-400 hover:text-gray-600 dark:text-gray-500" />
            </button>
        </div>
    );
};
