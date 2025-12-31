import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2, Loader2, Lock, Mail } from 'lucide-react';
import { useAuth } from './AuthContext';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
// type UserRole = 'super_admin' | 'branch_manager' | 'employee' | 'client'; 

const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be directly at least 6 characters"),
});

export const LoginPage = () => {
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const { user, profile, signOut, isLoading: isAuthLoading } = useAuth();

    // Where to redirect after login
    const from = location.state?.from?.pathname || '/';

    const form = useForm<z.infer<typeof loginSchema>>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });

    // 1. Redirect if already logged in
    useEffect(() => {
        if (!isAuthLoading && user && profile) {
            const userRole = profile.role;
            if (userRole === 'client') {
                navigate('/client/dashboard', { replace: true });
            } else if (userRole === 'employee') {
                navigate('/employee/dashboard', { replace: true });
            } else if (['super_admin', 'branch_manager'].includes(userRole)) {
                navigate('/admin/dashboard', { replace: true });
            }
        }
    }, [user, profile, isAuthLoading, navigate]);

    async function onSubmit(values: z.infer<typeof loginSchema>) {
        setIsLoading(true);
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email: values.email,
                password: values.password,
            });

            if (error) {
                toast({
                    title: "Login Failed",
                    description: error.message,
                    variant: "destructive",
                });
                return;
            }

            if (data.user) {
                // The AuthContext will catch this and update the state.
                // We'll wait for a moment or just rely on the useEffect redirect.
                // But for immediate feedback, we can fetch role here too.
                const { data: profileData } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();

                if (!profileData) {
                    toast({
                        title: "Profile Missing",
                        description: "Your account exists but no profile record was found.",
                        variant: "destructive",
                    });
                    return;
                }

                toast({
                    title: "Welcome back!",
                    description: "You have successfully logged in.",
                });

                const userRole = (profileData as any).role;
                const target = (from && from !== '/' && from !== '/login') ? from : null;

                if (userRole === 'client') {
                    navigate(target?.startsWith('/client') ? target : '/client/dashboard', { replace: true });
                } else if (userRole === 'employee') {
                    navigate(target?.startsWith('/employee') ? target : '/employee/dashboard', { replace: true });
                } else if (['super_admin', 'branch_manager'].includes(userRole)) {
                    navigate(target?.startsWith('/admin') ? target : '/admin/dashboard', { replace: true });
                } else {
                    navigate('/', { replace: true });
                }
            }
        } catch (err) {
            console.error(err);
            toast({
                title: "Error",
                description: "An unexpected error occurred.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }

    if (isAuthLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
            </div>
        );
    }

    // If logged in but no profile, show a clear message and logout button
    if (user && !profile) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
                <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl text-center space-y-4">
                    <h1 className="text-xl font-bold text-orange-600">Account Configuration Error</h1>
                    <p className="text-gray-600">Logged in as {user.email}, but your profile data is missing.</p>
                    <div className="flex flex-col gap-2">
                        <Button onClick={() => signOut()} variant="outline" className="w-full">
                            Sign Out and Try Again
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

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
                        Enter your credentials to access the system
                    </p>
                </div>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Email Address</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                                            <Input placeholder="name@company.com" className="pl-10" {...field} />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Password</FormLabel>
                                    <FormControl>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                                            <Input type="password" placeholder="••••••••" className="pl-10" {...field} />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex items-center justify-between text-sm">
                            <a href="#" className="font-medium text-brand-primary hover:text-brand-primary/80">
                                Forgot password?
                            </a>
                        </div>

                        <Button type="submit" className="w-full h-11 bg-brand-primary hover:bg-brand-primary/90 text-white" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Signing in...
                                </>
                            ) : (
                                "Sign in"
                            )}
                        </Button>
                    </form>
                </Form>

                <div className="text-center text-sm text-gray-500 mt-4">
                    Don't have an account? <span className="text-brand-primary cursor-pointer font-bold hover:underline" onClick={() => navigate('/register')}>Register</span>
                </div>
            </div>

            <div className="absolute bottom-4 text-center w-full text-xs text-gray-400">
                © {new Date().getFullYear()} Osan Projects. All rights reserved.
            </div>
        </div>
    );
};
