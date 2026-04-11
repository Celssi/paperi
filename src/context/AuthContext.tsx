'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  const isAllowedUser = useCallback((email: string | null): boolean => {
    return email ? ALLOWED_EMAILS.includes(email) : false;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async firebaseUser => {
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

      if (firebaseUser && isAllowedUser(firebaseUser.email)) {
        try {
          await createUser({
            email: firebaseUser.email!,
            displayName: firebaseUser.displayName || '',
            photoURL: firebaseUser.photoURL,
          });
        } catch (error) {
          console.error('Error creating/updating user:', error);
        }
      }
      setUser(firebaseUser);
      setLoading(false);
    });

    return unsubscribe;
  }, [isAllowedUser]);

  const signInWithGoogle = async (): Promise<boolean> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const userEmail = result.user.email;

      if (!isAllowedUser(userEmail)) {
        await firebaseSignOut(auth);
        throw new Error(
          'Pääsy estetty. Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.'
        );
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
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  const value = {
    user,
    loading,
    signInWithGoogle,
    signOut,
    isAllowedUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
