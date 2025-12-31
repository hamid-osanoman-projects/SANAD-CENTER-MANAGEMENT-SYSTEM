import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

interface AuthModalProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
    defaultTab?: 'login' | 'register';
}

export const AuthModal = ({ isOpen, onOpenChange, onSuccess, defaultTab = 'login' }: AuthModalProps) => {
    const [view, setView] = useState<'login' | 'register'>(defaultTab);

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px] rounded-3xl p-8 overflow-hidden">
                <DialogHeader className="mb-4">
                    <DialogTitle className="text-2xl font-black text-brand-primary">
                        {view === 'login' ? 'Sign In' : 'Create Account'}
                    </DialogTitle>
                    <DialogDescription>
                        {view === 'login'
                            ? 'Access your account to continue your application.'
                            : 'Join us to track your service requests and documents.'}
                    </DialogDescription>
                </DialogHeader>

                {view === 'login' ? (
                    <LoginForm
                        onSuccess={onSuccess}
                        onSwitchToRegister={() => setView('register')}
                    />
                ) : (
                    <RegisterForm
                        onSuccess={onSuccess}
                        onSwitchToLogin={() => setView('login')}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};
