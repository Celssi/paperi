import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Keep in sync with firestore.rules when adding allowed users
// Values from env vars - pass via .env (local) or Docker build args / Secret Manager (Cloud Run)
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
if (!apiKey) {
  console.error(
    'Firebase API key is missing. Set NEXT_PUBLIC_FIREBASE_API_KEY in .env (local) or Secret Manager (Cloud Run).'
  );
}
const firebaseConfig = {
  apiKey,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Firebase Storage for note images. Only initialized when a bucket is
// configured; callers must handle the missing-bucket case.
const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

export function getNoteStorage() {
  if (!storageBucket) {
    return null;
  }
  return getStorage(app);
}

// Allowed email addresses - keep in sync with firestore.rules
const allowedEmailsEnv = process.env.NEXT_PUBLIC_ALLOWED_EMAILS;
export const ALLOWED_EMAILS: string[] = allowedEmailsEnv
  ? allowedEmailsEnv.split(',').flatMap(email => {
      const trimmed = email.trim();
      return trimmed ? [trimmed] : [];
    })
  : ['lauri.mukkala.fi@gmail.com', 'henna.ahlqvist@gmail.com'];
