import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tiaoyin.app',
  appName: '调音节拍器',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
