import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import type { UserRole } from './types';
import React from 'react';

interface RequireAuthProps {
    allowedRoles?: UserRole[];
}

export const RequireAuth: React.FC<RequireAuthProps> = ({ allowedRoles }) => {
    const { user, profile, isLoading, signOut } = useAuth();
    const [isTimedOut, setIsTimedOut] = React.useState(false);
    const location = useLocation();

    React.useEffect(() => {
        let timer: any;
        if (isLoading) {
            timer = setTimeout(() => {
                setIsTimedOut(true);
            }, 10 * 1000); // 10 second timeout
        }
        return () => clearTimeout(timer);
    }, [isLoading]);

    if (isLoading) {
        return (
            <div className="h-screen w-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
                    <span className="text-sm text-gray-500">Verifying session...</span>
                    {isTimedOut && (
                        <div className="mt-4 text-center">
                            <p className="text-xs text-red-500 mb-2">This is taking longer than usual.</p>
                            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                                Reload Page
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (!profile) {
        return (
            <div className="h-screen flex items-center justify-center flex-col gap-6 p-4 text-center">
                <div className="bg-orange-50 p-6 rounded-full">
                    <Loader2 className="h-10 w-10 text-orange-600" />
                </div>
                <div className="space-y-2 max-w-md">
                    <h1 className="text-2xl font-bold text-orange-600">Profile Not Found</h1>
                    <p className="text-muted-foreground italic">Logged in as: {user.email}</p>
                    <p className="text-gray-600">
                        Your account authentication is active, but we couldn't find your profile details in the system.
                        This usually happens if your profile wasn't created yet or there is a database sync delay.
                    </p>
                </div>
                <div className="flex gap-4">
                    <Button variant="outline" onClick={() => window.location.reload()}>Retry Refresh</Button>
                    <Button variant="destructive" onClick={() => signOut()}>Sign Out</Button>
                </div>
            </div>
        );
    }

    if (allowedRoles && !allowedRoles.includes(profile.role)) {
        return (
            <div className="h-screen flex items-center justify-center flex-col gap-6 p-4 text-center">
                <h1 className="text-4xl font-black text-red-600">ACCESS DENIED</h1>
                <div className="space-y-2 text-gray-600 max-w-md">
                    <p>You do not have permission to access the <strong>{location.pathname}</strong> area.</p>
                    <p className="text-sm">Required roles: {allowedRoles.join(' or ')}</p>
                    <p className="text-sm">Your current role: <span className="font-bold underline">{profile.role}</span></p>
                </div>
                <div className="flex gap-4">
                    <Button variant="outline" onClick={() => window.history.back()}>Go Back</Button>
                    <Button variant="ghost" onClick={() => signOut()}>Switch Account</Button>
                </div>
            </div>
        );
    }

    return <Outlet />;
};
