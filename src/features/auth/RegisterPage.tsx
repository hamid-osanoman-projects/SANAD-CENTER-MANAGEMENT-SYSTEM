import React from 'react';
import { RegisterForm } from './RegisterForm';
import { Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const RegisterPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4 relative overflow-hidden">
            {/* Background Decoration */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-brand-primary/10 rounded-full blur-3xl" />
                <div className="absolute bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md space-y-8 bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 relative z-10">
                <div className="text-center space-y-2">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary mb-2">
                        <Building2 className="w-6 h-6" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                        Sanad Center Management
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Join our platform to access various services
                    </p>
                </div>

                <RegisterForm
                    onSuccess={() => navigate('/client/dashboard')}
                    onSwitchToLogin={() => navigate('/login')}
                />
            </div>

            <div className="absolute bottom-4 text-center w-full text-xs text-gray-400">
                © {new Date().getFullYear()} Osan Projects. All rights reserved.
            </div>
        </div>
    );
};
