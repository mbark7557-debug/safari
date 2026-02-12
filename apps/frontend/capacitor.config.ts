import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
    appId: 'com.safari.app',
    appName: 'Safari',
    webDir: 'dist',
    server: {
        androidScheme: 'https'
    }
};

export default config;
