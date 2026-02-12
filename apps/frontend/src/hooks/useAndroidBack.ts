import { useEffect } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { useNavigate, useLocation } from 'react-router-dom';

/**
 * Hook to handle Android hardware back button.
 * - If on a root tab (home, trips, chat, profile), it confirms exit.
 * - If on a sub-screen, it navigates back.
 */
export function useAndroidBack(onExit?: () => void) {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const handleBackButton = async () => {
            const isHome = location.pathname === '/app/home' && location.search === '';
            const otherRoots = ['/app/trips', '/app/chat', '/app/profile', '/app/dashboard'];
            const isOtherRoot = otherRoots.includes(location.pathname);

            if (isHome) {
                if (onExit) {
                    onExit();
                } else {
                    CapacitorApp.exitApp();
                }
            } else if (isOtherRoot) {
                navigate('/app/home');
            } else {
                navigate(-1);
            }
        };

        const listener = CapacitorApp.addListener('backButton', handleBackButton);

        return () => {
            listener.then(handler => handler.remove());
        };
    }, [navigate, location, onExit]);
}
