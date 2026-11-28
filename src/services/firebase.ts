/**
 * Firebase configuration and initialization.
 * Credentials are loaded from environment variables (EXPO_PUBLIC_* prefix).
 *
 * SETUP REQUIRED:
 *   1. Copy .env.example to .env
 *   2. Fill in your Firebase project credentials
 *   3. Enable Anonymous sign-in and create a Firestore database
 *   4. Deploy firestore.rules to protect per-user game history
 *
 * The app will run in OFFLINE/LOCAL mode if credentials are absent.
 */

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  initializeAuth,
  onAuthStateChanged,
  signInAnonymously,
  User,
} from 'firebase/auth';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = (): boolean => {
  return !!(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
  );
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }
  return app;
}

export function getDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  if (!db) {
    db = getFirestore(firebaseApp);
  }
  return db;
}

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;

  if (!auth) {
    if (Platform.OS === 'web') {
      auth = getAuth(firebaseApp);
    } else {
      try {
        auth = initializeAuth(firebaseApp, {
          persistence: FirebaseAuth.getReactNativePersistence(AsyncStorage),
        });
      } catch (error) {
        if (
          error instanceof Error &&
          'code' in error &&
          error.code === 'auth/already-initialized'
        ) {
          auth = getAuth(firebaseApp);
        } else {
          throw error;
        }
      }
    }
  }

  return auth;
}

export async function ensureAnonymousUser(): Promise<User | null> {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) return null;

  if (!firebaseAuth.currentUser) {
    await new Promise<void>((resolve, reject) => {
      let unsubscribe = () => {};
      unsubscribe = onAuthStateChanged(
        firebaseAuth,
        () => {
          unsubscribe();
          resolve();
        },
        error => {
          unsubscribe();
          reject(error);
        },
      );
    });
  }

  if (firebaseAuth.currentUser) return firebaseAuth.currentUser;
  const credential = await signInAnonymously(firebaseAuth);
  return credential.user;
}
