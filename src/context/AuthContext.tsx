'use client';

import { createContext, use, useEffect, useState, useCallback, useMemo, type ReactNode } from 'react';
import {
  type User as FirebaseUser,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider, ALLOWED_EMAILS } from '@/lib/firebase';
import { createUser } from '@/lib/firestore';

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  /** Palauttaa true onnistuneesta kirjautumisesta; false jos käyttäjä sulki popupin. */
  signInWithGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
  isAllowedUser: (email: string | null) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function signOut() {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  const isAllowedUser = useCallback((email: string | null): boolean => {
    return email ? ALLOWED_EMAILS.includes(email) : false;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void (async () => {
        if (firebaseUser && !isAllowedUser(firebaseUser.email)) {
          try {
            await firebaseSignOut(auth);
          } catch (error) {
            console.error('Error signing out disallowed user:', error);
          }
          setUser(null);
          setLoading(false);
          return;
        }

        // Show the app (and start the notes query) right away; the profile
        // upsert runs in parallel instead of blocking the first paint.
        setUser(firebaseUser);
        setLoading(false);

        if (firebaseUser && isAllowedUser(firebaseUser.email)) {
          createUser({
            email: firebaseUser.email!,
            displayName: firebaseUser.displayName || '',
            photoURL: firebaseUser.photoURL,
          }).catch((error) => {
            console.error('Error creating/updating user:', error);
          });
        }
      })();
    });

    return unsubscribe;
  }, [isAllowedUser]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const userEmail = result.user.email;

      if (!isAllowedUser(userEmail)) {
        await firebaseSignOut(auth);
        throw new Error('Pääsy estetty. Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.');
      }
      return true;
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        return false;
      }
      console.error('Error signing in with Google:', error);
      throw error;
    }
  }, [isAllowedUser]);

  const value = useMemo(
    () => ({
      user,
      loading,
      signInWithGoogle,
      signOut,
      isAllowedUser,
    }),
    [user, loading, signInWithGoogle, isAllowedUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// oxlint-disable-next-line react/only-export-components -- hook is tied to provider context
export function useAuth() {
  const context = use(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
