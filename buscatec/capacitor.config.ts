import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.buscatec.app',
  appName: 'BUSCATEC',
  webDir: 'dist',

  server: {
    androidScheme: 'http',
    cleartext: true
  }
};

export default config;