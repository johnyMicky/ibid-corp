import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";

let auth;

export function clientAuth() {
  if (!auth) {
    auth = getAuth(initializeApp({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    }));
    const emulator = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL;
    if (emulator && import.meta.env.DEV) connectAuthEmulator(auth, emulator);
  }
  return auth;
}

export async function currentIdentity() {
  if (typeof window === "undefined") return null;
  const auth = clientAuth();
  await auth.authStateReady();
  return auth.currentUser;
}
