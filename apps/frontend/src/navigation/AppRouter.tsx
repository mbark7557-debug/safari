import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { MainTabs } from './MainTabs';
import { Loader2 } from 'lucide-react';

// Lazy Load Components
const AuthView = lazy(() => import('../features/auth/AuthPage').then(module => ({ default: module.AuthView })));
const HomeView = lazy(() => import('../pages/Home').then(module => ({ default: module.HomeView })));
const MyTripsView = lazy(() => import('../pages/MyTrips').then(module => ({ default: module.MyTripsView })));
const ChatView = lazy(() => import('../features/chat/ChatPage').then(module => ({ default: module.ChatView })));
const ProfileView = lazy(() => import('../pages/Profile').then(module => ({ default: module.ProfileView })));
const AdminDashboard = lazy(() => import('../pages/AdminDashboard').then(module => ({ default: module.AdminDashboard })));
const AgencyDashboard = lazy(() => import('../pages/AgencyDashboard').then(module => ({ default: module.AgencyDashboard })));
const MaintenancePage = lazy(() => import('../pages/MaintenancePage').then(module => ({ default: module.MaintenancePage })));

const LoadingScreen = () => (
    <div className="flex items-center justify-center h-screen bg-gray-50">
        <Loader2 className="text-purple-600 animate-spin" size={32} />
    </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <LoadingScreen />;
    }

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    return <>{children}</>;
};

const DashboardWrapper: React.FC = () => {
    const { user } = useAuth();

    if (!user) return <Navigate to="/auth" replace />;

    if (user.role === 'admin') {
        return <AdminDashboard />;
    }

    if (user.role === 'agency_manager') {
        return <AgencyDashboard />; // Manager sees Agency Dashboard
    }

    if (user.role === 'employee') {
        return <AgencyDashboard />; // Employee also sees Agency Dashboard (or specific employee view if needed)
    }

    // Passengers shouldn't be here, redirect to home
    return <Navigate to="/app/home" replace />;
};

// 🚀 توجيه المستخدمين حسب دورهم
const RoleBasedRedirect: React.FC = () => {
    const { user, isLoading } = useAuth();

    if (isLoading) return <LoadingScreen />;
    if (!user) return <Navigate to="/auth" replace />;

    // Admin, Manager, Employee → Dashboard مباشرة
    if (user.role === 'admin' || user.role === 'agency_manager' || user.role === 'employee') {
        return <Navigate to="/app/dashboard" replace />;
    }

    // Passengers → Home
    return <Navigate to="/app/home" replace />;
};

const MaintenanceWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [maintenanceMode, setMaintenanceMode] = React.useState(false);
    const { user, isLoading } = useAuth();
    const [checking, setChecking] = React.useState(true);

    React.useEffect(() => {
        import('../services/storage').then(({ StorageService }) => {
            StorageService.getSystemSettings().then(settings => {
                setMaintenanceMode(settings.maintenanceMode);
                setChecking(false);
            });
        });
    }, []);

    if (checking || isLoading) return <LoadingScreen />;

    if (maintenanceMode && user?.role !== 'admin') {
        return <MaintenancePage />;
    }

    return <>{children}</>;
};

export const AppRouter: React.FC = () => {
    return (
        <Suspense fallback={<LoadingScreen />}>
            <Routes>
                {/* Auth Route */}
                <Route path="/auth" element={<AuthView />} />

                {/* Protected App Routes */}
                <Route path="/app" element={
                    <MaintenanceWrapper>
                        <ProtectedRoute>
                            <MainTabs />
                        </ProtectedRoute>
                    </MaintenanceWrapper>
                }>
                    <Route index element={<RoleBasedRedirect />} />
                    <Route path="home" element={<HomeView />} />
                    <Route path="trips" element={<MyTripsView />} />
                    <Route path="chat" element={<ChatView />} />
                    <Route path="profile" element={<ProfileView />} />

                    {/* Role specific dashboards */}
                    <Route path="dashboard" element={<DashboardWrapper />} />
                </Route>

                {/* Default Redirect */}
                <Route path="*" element={<RoleBasedRedirect />} />
            </Routes>
        </Suspense>
    );
};
