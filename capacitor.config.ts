import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vexra.mobile',
  appName: 'VEXRA',
  webDir: 'dist',
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
  },
  server: {
    // Keep this unset for production builds. Do not put private API keys here.
  },
};

export default config;
