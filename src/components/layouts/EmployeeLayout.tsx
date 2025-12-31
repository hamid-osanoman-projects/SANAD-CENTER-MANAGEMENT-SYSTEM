import { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Globe, LogOut, LayoutDashboard, Users, FileText, PlusCircle, Briefcase, HelpCircle, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useAuth } from "@/features/auth/AuthContext";
import { NotificationDropdown } from '@/features/notifications';
import { InternalSupportModal } from '@/features/employee/InternalSupportModal';
import { useQueryClient } from '@tanstack/react-query';

export const EmployeeLayout = () => {
    const { t, i18n } = useTranslation();
    const { signOut, profile } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isSupportOpen, setIsSupportOpen] = useState(false);

    const toggleLang = () => {
        i18n.changeLanguage(i18n.language === 'en' ? 'ar' : 'en');
    };

    const queryClient = useQueryClient();
    const handleSignOut = async () => {
        await signOut();
        queryClient.clear();
        navigate('/login');
    };

    const isActive = (path: string) => location.pathname === path;

    const NavItem = ({ to, icon: Icon, label }: { to: string, icon: any, label: string }) => (
        <li>
            <Link
                to={to}
                className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${isActive(to)
                    ? 'bg-brand-primary/10 text-brand-primary font-medium'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                    }`}
            >
                <Icon className="h-5 w-5" />
                {label}
            </Link>
        </li>
    );

    return (
        <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
            {/* Employee Sidebar */}
            <nav className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-4 hidden md:flex flex-col">
                <div className="flex items-center gap-2 mb-8 px-2">
                    <div className="bg-brand-primary h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold">S</div>
                    <div className="text-xl font-bold text-brand-primary">SANAD</div>
                </div>

                <div className="space-y-6 flex-1">
                    <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-2">{t('employees.workspace')}</div>
                        <ul className="space-y-1">
                            <NavItem to="/employee/dashboard" icon={LayoutDashboard} label={t('employees.my_dashboard')} />
                            <NavItem to="/employee/works" icon={Briefcase} label={t('employees.my_works')} />
                            <NavItem to="/employee/finance" icon={FileText} label={t('employees.my_invoices')} />
                            <NavItem to="/employee/clients" icon={Users} label={t('employees.my_clients')} />
                        </ul>
                    </div>


                </div>

                <div className="mt-auto px-2 space-y-2">
                    <Button
                        variant="ghost"
                        className="w-full justify-start text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                        onClick={() => setIsSupportOpen(true)}
                    >
                        <HelpCircle className="mr-2 h-4 w-4" />
                        {t('employees.admin_support')}
                    </Button>
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{profile?.full_name}</div>
                        <div className="text-xs text-gray-500 capitalize">{profile?.role?.replace('_', ' ')}</div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="flex-1 flex flex-col">
                <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6">
                    <div className="md:hidden flex items-center gap-2">
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="ghost" size="icon">
                                    <Menu className="h-6 w-6" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="w-[300px]">
                                <SheetTitle className="sr-only">Mobile Navigation Menu</SheetTitle>
                                <SheetDescription className="sr-only">Access your workspace and support options.</SheetDescription>
                                <div className="flex items-center gap-2 mb-8 px-2">
                                    <div className="bg-brand-primary h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold">S</div>
                                    <div className="text-xl font-bold text-brand-primary">SANAD</div>
                                </div>
                                <div className="space-y-6 flex-1">
                                    <div>
                                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-2">{t('employees.workspace')}</div>
                                        <ul className="space-y-1">
                                            <NavItem to="/employee/dashboard" icon={LayoutDashboard} label={t('employees.my_dashboard')} />
                                            <NavItem to="/employee/works" icon={Briefcase} label={t('employees.my_works')} />
                                            <NavItem to="/employee/finance" icon={FileText} label={t('employees.my_invoices')} />
                                            <NavItem to="/employee/clients" icon={Users} label={t('employees.my_clients')} />
                                        </ul>
                                    </div>
                                    <div className="mt-8 px-2">
                                        <Button
                                            variant="ghost"
                                            className="w-full justify-start text-orange-600 hover:text-orange-700 hover:bg-orange-50 px-0"
                                            onClick={() => setIsSupportOpen(true)}
                                        >
                                            <HelpCircle className="mr-2 h-4 w-4" />
                                            {t('employees.admin_support')}
                                        </Button>
                                    </div>
                                </div>
                            </SheetContent>
                        </Sheet>
                        <span className="font-bold text-brand-primary">SANAD</span>
                    </div>
                    <div className="flex items-center gap-4 ml-auto">
                        <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setIsSupportOpen(true)}>Help</Button>
                        <NotificationDropdown />
                        <Button variant="ghost" size="icon" onClick={toggleLang}>
                            <Globe className="h-5 w-5 text-gray-500" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={handleSignOut} title="Sign Out">
                            <LogOut className="h-5 w-5 text-red-500" />
                        </Button>
                    </div>
                </header>
                <main className="p-6 flex-1 overflow-auto">
                    <Outlet />
                </main>
            </div>

            <InternalSupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />
        </div>
    );
};
