import {initializeApp, getApps, FirebaseApp} from 'firebase/app';
import {initializeFirestore} from 'firebase/firestore';

let app: FirebaseApp | null = null;

export function getFirebaseApp() {
  if (app) {return app;}
  if (getApps().length > 0) {
    app = getApps()[0];
    return app;
  }
  console.log('Initializing Firebase App...');
  const cfg: any = (globalThis as any).__FIREBASE_CONFIG__;
  if (!cfg) {
    console.error('Firebase config missing in getFirebaseApp');
    throw new Error('Firebase config missing');
  }

  console.log('Firebase Config found, initializing...');
  app = initializeApp(cfg);

  // Initialize Firestore with specific settings to improve stability on Web
  // This helps avoid some net::ERR_ABORTED errors during hot reloads or unstable connections
  try {
    initializeFirestore(app, {
      experimentalForceLongPolling: true,
      experimentalAutoDetectLongPolling: true,
    });
  } catch (e) {
    // Ignore if already initialized
    console.log('Firestore already initialized or config error', e);
  }

  return app;
}
