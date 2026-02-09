import {setLogLevel} from 'firebase/app';

export const firebaseConfig = {
  apiKey: 'AIzaSyBmX3lvzXjeBwHD36eYnLvIm_V0Zrtx3Uw',
  authDomain: 'winway-8d0a0.firebaseapp.com',
  projectId: 'winway-8d0a0',
  storageBucket: 'winway-8d0a0.firebasestorage.app',
  messagingSenderId: '686898031686',
  appId: '1:686898031686:web:17448b0b8a484e1c21ae47',
  measurementId: 'G-H983T8EXQX',
};

// Inject into global scope for compatibility with existing service code
(globalThis as any).__FIREBASE_CONFIG__ = firebaseConfig;
(globalThis as any).__GOOGLE_WEB_CLIENT_ID__ = 'YOUR_GOOGLE_WEB_CLIENT_ID'; // Update this if you use Google Sign-In

// Reduce Firebase SDK log noise in development
try {
  setLogLevel('error');
} catch {}
