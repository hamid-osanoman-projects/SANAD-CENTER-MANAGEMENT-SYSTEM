
import { Routes, Route, Outlet, Link, useNavigate, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Globe, LogOut } from "lucide-react";

import { AuthProvider, useAuth } from "@/features/auth/AuthContext";
import { LoginPage } from "@/features/auth/LoginPage";
import { RegisterPage } from "@/features/auth/RegisterPage";
import { RequireAuth } from "@/features/auth/RequireAuth";

import { BranchManagerPage, EmployeeManagerPage, AdminDashboardHome, ServiceManagerPage, GlobalTicketManager, FinanceManagerPage, AdminSupportPage } from '@/features/admin';
import { ProcessView, ClientManager, CreateTicketPage, EmployeeDashboard, FinancePage } from '@/features/employee';
import { TaskBoard } from '@/features/employee/TaskBoard';
import { ClientTicketView, ServiceCatalog, ClientDashboard } from '@/features/client';
import { EmployeeLayout } from "@/components/layouts/EmployeeLayout";
import { NotificationDropdown } from '@/features/notifications';
import { Toaster } from "@/components/ui/toaster";
import { ReloadPrompt } from "@/components/ReloadPrompt";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

function PortalPage() {
  const { user, isClient } = useAuth();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 shadow-sm p-4 flex justify-between items-center sticky top-0 z-10">
        <div className="text-xl font-bold text-brand-primary">{t('nav.portal_name')}</div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <Link to={isClient ? "/client/dashboard" : "/admin/dashboard"} className="text-sm font-medium text-gray-700 hover:text-brand-primary">
              {t('employees.my_dashboard')}
            </Link>
          ) : (
            <Link to="/login" className="text-sm font-medium text-brand-primary hover:underline">
              {t('common.login')}
            </Link>
          )}
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetTitle className="sr-only">{t('common.portal_nav')}</SheetTitle>
              <SheetDescription className="sr-only">{t('common.portal_desc')}</SheetDescription>
              <div className="text-xl font-bold text-brand-primary mb-6">{t('nav.portal_name')}</div>
              <nav className="flex flex-col gap-4">
                {user ? (
                  <Link to={isClient ? "/client/dashboard" : "/admin/dashboard"} className="text-lg font-medium text-gray-700 hover:text-brand-primary">
                    {t('employees.my_dashboard')}
                  </Link>
                ) : (
                  <Link to="/login" className="text-lg font-medium text-brand-primary hover:underline">
                    {t('common.login')}
                  </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <ServiceCatalog />
    </div>
  );
}

function Layout() {
  const { t, i18n } = useTranslation();
  const { signOut, profile, isAdmin, isEmployee, isClient } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const toggleLang = () => {
    i18n.changeLanguage(i18n.language === 'en' ? 'ar' : 'en');
  };

  const handleSignOut = async () => {
    await signOut();
    queryClient.clear();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-4 hidden md:block">
        <div className="text-xl font-bold mb-8 text-brand-primary">{t('nav.system_name')}</div>
        <ul className="space-y-2">
          {/* Common Links? or maybe Dashboard is dependent on role */}

          {isAdmin && (
            <>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4">{t('nav.admin_section')}</div>
              <li><Link to="/admin/dashboard" className="block p-2 hover:bg-gray-100 rounded">{t('nav.dashboard')}</Link></li>
              <li><Link to="/admin/branches" className="block p-2 hover:bg-gray-100 rounded">{t('nav.branches')}</Link></li>
              <li><Link to="/admin/employees" className="block p-2 hover:bg-gray-100 rounded">{t('nav.employees')}</Link></li>
              <li><Link to="/admin/services" className="block p-2 hover:bg-gray-100 rounded">{t('nav.services')}</Link></li>
              <li><Link to="/admin/finance" className="block p-2 hover:bg-gray-100 rounded">{t('nav.finance')}</Link></li>
              <li><Link to="/admin/all-tickets" className="block p-2 hover:bg-gray-100 rounded">{t('nav.global_tickets')}</Link></li>
              <li><Link to="/admin/support" className="block p-2 hover:bg-gray-100 rounded">{t('nav.support_requests')}</Link></li>
            </>
          )}

          {isEmployee && (
            <>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4">{t('nav.workspace_section')}</div>
              {!isAdmin && <li><Link to="/admin/dashboard" className="block p-2 hover:bg-gray-100 rounded">{t('nav.dashboard')}</Link></li>}
              {/* Note: Employees might share the dashboard or have their own. For now sharing admin dashboard for visual continuity per request */}

              <li><Link to="/employee/tickets" className="block p-2 hover:bg-gray-100 rounded">{t('nav.tickets')}</Link></li>
              <li><Link to="/employee/create-ticket" className="block p-2 hover:bg-gray-100 rounded bg-brand-primary text-white font-medium">+ {t('nav.raise_ticket')}</Link></li>
              <li><Link to="/employee/clients" className="block p-2 hover:bg-gray-100 rounded">{t('nav.clients')}</Link></li>
            </>
          )}

          {isClient && (
            <>
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4">{t('nav.client_section')}</div>
              <li><Link to="/client/dashboard" className="block p-2 hover:bg-gray-100 rounded">{t('nav.my_dashboard')}</Link></li>
              <li><Link to="/portal" className="block p-2 hover:bg-gray-100 rounded">{t('nav.new_request')}</Link></li>
            </>
          )}
        </ul>
      </nav>
      <div className="flex-1 flex flex-col">
        <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4">
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] sm:w-[400px]">
                <SheetTitle className="sr-only">Main Navigation</SheetTitle>
                <SheetDescription className="sr-only">Access dashboard and features.</SheetDescription>
                <div className="text-xl font-bold mb-8 text-brand-primary">{t('nav.system_name')}</div>
                <ul className="space-y-2">
                  {isAdmin && (
                    <>
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4">{t('nav.admin_section')}</div>
                      <li><Link to="/admin/dashboard" className="block p-2 hover:bg-gray-100 rounded">{t('nav.dashboard')}</Link></li>
                      <li><Link to="/admin/branches" className="block p-2 hover:bg-gray-100 rounded">{t('nav.branches')}</Link></li>
                      <li><Link to="/admin/employees" className="block p-2 hover:bg-gray-100 rounded">{t('nav.employees')}</Link></li>
                      <li><Link to="/admin/services" className="block p-2 hover:bg-gray-100 rounded">{t('nav.services')}</Link></li>
                      <li><Link to="/admin/finance" className="block p-2 hover:bg-gray-100 rounded">{t('nav.finance')}</Link></li>
                      <li><Link to="/admin/all-tickets" className="block p-2 hover:bg-gray-100 rounded">{t('nav.global_tickets')}</Link></li>
                      <li><Link to="/admin/support" className="block p-2 hover:bg-gray-100 rounded">{t('nav.support_requests')}</Link></li>
                    </>
                  )}

                  {isEmployee && (
                    <>
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4">{t('nav.workspace_section')}</div>
                      {!isAdmin && <li><Link to="/admin/dashboard" className="block p-2 hover:bg-gray-100 rounded">{t('nav.dashboard')}</Link></li>}

                      <li><Link to="/employee/tickets" className="block p-2 hover:bg-gray-100 rounded">{t('nav.tickets')}</Link></li>
                      <li><Link to="/employee/create-ticket" className="block p-2 hover:bg-gray-100 rounded bg-brand-primary text-white font-medium">+ {t('nav.raise_ticket')}</Link></li>
                      <li><Link to="/employee/clients" className="block p-2 hover:bg-gray-100 rounded">{t('nav.clients')}</Link></li>
                    </>
                  )}

                  {isClient && (
                    <>
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4">{t('nav.client_section')}</div>
                      <li><Link to="/client/dashboard" className="block p-2 hover:bg-gray-100 rounded">{t('nav.my_dashboard')}</Link></li>
                      <li><Link to="/portal" className="block p-2 hover:bg-gray-100 rounded">{t('nav.new_request')}</Link></li>
                    </>
                  )}
                </ul>
              </SheetContent>
            </Sheet>
          </div>
          <div className="flex items-center gap-4 ml-auto">
            <span className="text-sm text-gray-500 mr-2">
              {profile?.full_name} ({profile?.role})
            </span>
            <NotificationDropdown />
            <Button variant="outline" size="icon" onClick={toggleLang}>
              <Globe className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleSignOut} title={t('nav.sign_out')}>
              <LogOut className="h-4 w-4 text-red-500" />
            </Button>
          </div>
        </header>
        <main className="p-4 flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Public Portal Route - Accessible by anyone, but maybe we want to wrap it too? */}
        <Route path="/portal" element={<PortalPage />} />

        {/* Protected Routes */}
        <Route element={<RequireAuth allowedRoles={['super_admin', 'branch_manager', 'employee', 'client']} />}>
          {/* Employee Routes (New Layout) - Removed super_admin */}
          <Route element={<RequireAuth allowedRoles={['employee', 'branch_manager']} />}>
            <Route element={<EmployeeLayout />}>
              <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
              <Route path="/employee/finance" element={<FinancePage />} />
              <Route path="/employee/works" element={<TaskBoard />} />
              <Route path="/employee/works/:ticketId" element={<ProcessView />} />
              {/* <Route path="/employee/services" element={<ServiceList />} /> */}
              <Route path="employee/clients" element={<ClientManager />} />
              <Route path="employee/create-ticket" element={<CreateTicketPage />} />
            </Route>
          </Route>

          {/* Admin Only Routes - Keep existing layout? No, Admin likely needs AdminLayout (which is valid for current Layout component) */}
          <Route element={<RequireAuth allowedRoles={['super_admin', 'branch_manager']} />}>
            <Route element={<Layout />}>
              <Route path="admin/dashboard" element={<AdminDashboardHome />} />
              <Route path="admin/branches" element={<BranchManagerPage />} />
              <Route path="admin/employees" element={<EmployeeManagerPage />} />
              <Route path="admin/services" element={<ServiceManagerPage />} />
              <Route path="admin/finance" element={<FinanceManagerPage />} />
              <Route path="admin/all-tickets" element={<GlobalTicketManager />} />
              <Route path="admin/support" element={<AdminSupportPage />} />
            </Route>
          </Route>

          {/* Client Routes */}
          <Route element={<RequireAuth allowedRoles={['client']} />}>
            <Route element={<Layout />}> {/* Client routes also use the general Layout */}
              <Route path="client/dashboard" element={<ClientDashboard />} />
              <Route path="client/tickets/:ticketId" element={<ClientTicketView />} />
            </Route>
          </Route>

        </Route>

      </Routes>
      <Toaster />
      <ReloadPrompt />
    </AuthProvider>
  );
}

export default App;
