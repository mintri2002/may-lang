import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.maylang.cloudfishing',
  appName: 'Mây Lặng',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#141E3C',
    allowMixedContent: false,
  },
};

export default config;
