import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, User, handleFirestoreError } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { UserProfileMetadata } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfileMetadata | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileMetadata | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      // Clean up previous profile listener if it exists
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setUser(user);
      
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        
        try {
          // Ensure user doc exists
          const userDoc = await getDoc(userDocRef).catch(e => handleFirestoreError(e, 'get', userDocRef.path));
          if (!userDoc.exists()) {
            await setDoc(userDocRef, {
              uid: user.uid,
              email: user.email?.toLowerCase(),
              displayName: user.displayName,
              photoURL: user.photoURL,
              onboardingCompleted: false,
              detectedProfile: 'standard',
              disorderSeverity: 'none',
              currentUnitIndex: 0,
              createdAt: serverTimestamp(),
              lastLogin: serverTimestamp()
            }).catch(e => handleFirestoreError(e, 'create', userDocRef.path));
          } else {
            // Update last login
            await setDoc(userDocRef, { 
              lastLogin: serverTimestamp(),
              email: user.email?.toLowerCase() // Ensure it's lowercase if it wasn't before
            }, { merge: true })
              .catch(e => handleFirestoreError(e, 'update', userDocRef.path));
          }

          // Listen for profile changes
          unsubscribeProfile = onSnapshot(userDocRef, 
            (doc) => {
              if (doc.exists()) {
                const data = doc.data();
                setProfile({
                  uid: user.uid,
                  onboardingCompleted: data.onboardingCompleted || false,
                  detectedProfile: data.detectedProfile || null,
                  disorderSeverity: data.disorderSeverity || null,
                  currentUnitIndex: data.currentUnitIndex || 0,
                  dyslexiaSettings: data.dyslexiaSettings,
                  deepFocusSettings: data.deepFocusSettings,
                });
              } else {
                setProfile(null);
              }
              setLoading(false);
            },
            (error) => {
              try {
                handleFirestoreError(error, 'list', userDocRef.path);
              } catch (e) {
                console.error("Profile listener error:", e);
              }
              setLoading(false);
            }
          );
        } catch (error) {
          console.error("Auth initialization error:", error);
          setLoading(false);
        }
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
