import { Platform } from 'react-native';
import Constants from 'expo-constants';

function resolveHost() {
  const host = (Constants as any)?.expoConfig?.hostUri || '';
  const raw = host.split(':')[0];
  const isIP = /^\d+\.\d+\.\d+\.\d+$/.test(raw);
  
  // --- PRODUCTION CONFIG ---
  // If you have a deployed server, uncomment the line below and add your URL:
  // return 'https://your-app-name.onrender.com';
  // -------------------------

  if (Platform.OS === 'web') {
    const h = (global as any)?.window?.location?.hostname || 'localhost';
    return `http://${h}:4000`;
  }
  if (Platform.OS === 'android') {
    // If running in Expo Go on Android Emulator, hostUri might be localhost, but we need 10.0.2.2
    // If running on physical device via LAN, hostUri is the PC IP.
    if (!host || raw === 'localhost' || raw === '127.0.0.1') {
      return 'http://10.0.2.2:4000';
    }
    return `http://${raw}:4000`;
  }
  if (isIP) {
    return `http://${raw}:4000`;
  }
  return 'http://localhost:4000';
}

export const SERVER_URL = resolveHost();
console.log('Configured SERVER_URL:', SERVER_URL);
export const SHOW_LIVE_EVENT = false;
