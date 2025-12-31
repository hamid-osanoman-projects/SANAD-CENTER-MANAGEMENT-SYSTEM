
import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface BranchExampleProps {
    color: string;
    name: string;
}

export const BranchExample: React.FC<BranchExampleProps> = ({ color, name }) => {
    // Simple contrast logic (duplicate of ThemeWrapper for preview)
    const getContrast = (hex: string) => {
        if (!hex) return 'white';
        const r = parseInt(hex.substring(1, 3), 16);
        const g = parseInt(hex.substring(3, 5), 16);
        const b = parseInt(hex.substring(5, 7), 16);
        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
        return (yiq >= 128) ? 'black' : 'white';
    };

    const contrast = getContrast(color);

    return (
        <Card className="w-full max-w-md overflow-hidden border-2 shadow-xl">
            <div
                className="h-12 flex items-center px-4 justify-between"
                style={{ backgroundColor: color, color: contrast }}
            >
                <span className="font-bold">{name || 'Branch Name'}</span>
                <div className="flex gap-2 text-xs opacity-80">
                    <span>EN</span>
                    <span>AR</span>
                </div>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-900 space-y-4">
                <div className="h-20 bg-white dark:bg-gray-800 rounded shadow p-2 flex flex-col justify-center items-center gap-2">
                    <div className="text-sm text-gray-500">Welcome to</div>
                    <div className="font-bold text-xl" style={{ color: color }}>{name || 'Service Center'}</div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <div className="h-16 bg-white dark:bg-gray-800 rounded shadow p-2 flex items-center justify-center border-l-4" style={{ borderLeftColor: color }}>
                        Ticket #001
                    </div>
                    <div className="h-16 bg-white dark:bg-gray-800 rounded shadow p-2 flex items-center justify-center border-l-4" style={{ borderLeftColor: color }}>
                        Ticket #002
                    </div>
                </div>

                <Button className="w-full" style={{ backgroundColor: color, color: contrast }}>
                    New Ticket
                </Button>
            </div>
        </Card>
    );
};

