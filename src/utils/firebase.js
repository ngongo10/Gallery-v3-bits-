import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAJRRaHCof3UZoQRHlAk0n-qcZMW_A4sWQ',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'notification-otp-a3f7c.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'notification-otp-a3f7c',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'notification-otp-a3f7c.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '671633984242',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:671633984242:web:53fd632d5928c4a2a21e6b',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
auth.languageCode = 'vi';
