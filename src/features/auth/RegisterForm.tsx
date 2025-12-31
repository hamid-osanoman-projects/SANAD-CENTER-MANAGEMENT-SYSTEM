import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { supabase } from '@/lib/supabase';
import { Loader2, Mail, Lock, User, Phone } from 'lucide-react';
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

const registerSchema = z.object({
    full_name: z.string().min(3, "Full name must be at least 3 characters"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(8, "Phone number must be at least 8 digits"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

interface RegisterFormProps {
    onSuccess?: () => void;
    onSwitchToLogin?: () => void;
}

export const RegisterForm = ({ onSuccess, onSwitchToLogin }: RegisterFormProps) => {
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const form = useForm<z.infer<typeof registerSchema>>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            full_name: "",
            email: "",
            phone: "",
            password: "",
        },
    });

    async function onSubmit(values: z.infer<typeof registerSchema>) {
        setIsLoading(true);
        try {
            // 1. Sign up user
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: values.email,
                password: values.password,
                options: {
                    data: {
                        full_name: values.full_name,
                    }
                }
            });

            if (authError) throw authError;

            if (authData.user) {
                // 2. Create profile
                // We attempt to create the profile, but we don't block the UI if it fails due to RLS 
                // because the metadata is already in auth.users and the system can recover.
                try {
                    const { error: profileError } = await supabase.from('profiles').insert({
                        id: authData.user.id,
                        full_name: values.full_name,
                        role: 'client',
                    } as any);

                    if (profileError) {
                        console.warn("Profile creation deferred or RLS blocked:", profileError.message);
                    }
                } catch (e) {
                    console.error("Profile insert exception:", e);
                }

                if (authData.session) {
                    toast({
                        title: "Account Created!",
                        description: "Welcome! We are submitting your application and taking you to your dashboard...",
                    });
                    onSuccess?.();
                } else {
                    toast({
                        title: "Action Required: Verify Email",
                        description: "An email has been sent to you. Please confirm your email address to complete your application.",
                    });
                    // Don't call onSuccess yet because they aren't authenticated
                }
            }
        } catch (err: any) {
            console.error("Full Registration Error:", err);

            // Handle Rate Limit (429)
            if (err.status === 429 || err.message?.includes('429') || err.message?.includes('request this after')) {
                const waitTime = err.message.match(/\d+/) || ["some"];
                toast({
                    title: "Slow Down",
                    description: `Security check: Please wait ${waitTime} seconds before trying again.`,
                    variant: "destructive",
                });
                return;
            }

            toast({
                title: "Registration Error",
                description: err.message || "An unexpected error occurred.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="space-y-6">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                        control={form.control}
                        name="full_name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Full Name</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <User className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                                        <Input placeholder="John Doe" className="pl-10" {...field} />
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Email Address</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                                        <Input placeholder="name@example.com" className="pl-10" {...field} />
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Phone Number</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                                        <Input placeholder="9XXXXXXX" className="pl-10" {...field} />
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

                    <Button type="submit" className="w-full h-11 bg-brand-primary hover:bg-brand-primary/90 text-white font-bold" disabled={isLoading}>
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Creating Account...
                            </>
                        ) : (
                            "Create Account"
                        )}
                    </Button>
                </form>
            </Form>

            <div className="text-center text-sm text-gray-500">
                Already have an account?{" "}
                <button
                    onClick={onSwitchToLogin}
                    className="text-brand-primary font-bold hover:underline"
                >
                    Sign In
                </button>
            </div>
        </div>
    );
};
