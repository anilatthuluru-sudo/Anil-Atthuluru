import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import staticRetailParkJson from '../data/retailParkData.json';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  OperationType,
  PORTFOLIO_DOC_ID,
  testFirestoreConnection,
} from '../firebase/firebase';
import type { RetailParkContent } from '../types/retailPark';

const BASE_CONTENT = staticRetailParkJson as RetailParkContent;

export interface RetailParkDataState {
  content: RetailParkContent;
  syncStatus: 'static-json' | 'firestore-synced';
  user: User | null;
  isAdmin: boolean;
  isSyncing: boolean;
  syncNotice: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateMallHeaderOverride: (mallName: string, tagline: string) => Promise<void>;
}

/**
 * Primary source of truth is the static JSON bundle (instant first paint, Netlify-ready).
 * When Firebase Firestore is reachable, an optional non-blocking listener overlays any
 * published owner edits (mall name / tagline) while strictly preserving verified resume facts.
 */
export function useRetailParkData(): RetailParkDataState {
  const [content, setContent] = useState<RetailParkContent>(BASE_CONTENT);
  const [syncStatus, setSyncStatus] = useState<'static-json' | 'firestore-synced'>('static-json');
  const [user, setUser] = useState<User | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const isAdmin = Boolean(
    user?.email &&
      user.emailVerified &&
      user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    let active = true;
    let unsubDoc: (() => void) | null = null;

    testFirestoreConnection()
      .then((online) => {
        if (!active || !online) return;
        const profileRef = doc(db, 'portfolios', PORTFOLIO_DOC_ID);
        unsubDoc = onSnapshot(
          profileRef,
          (snap) => {
            if (!active) return;
            if (snap.exists()) {
              const data = snap.data() as Record<string, unknown>;
              const cloudMallName =
                typeof data.mallName === 'string' && data.mallName.trim().length >= 2
                  ? data.mallName.trim()
                  : null;
              const cloudTagline =
                typeof data.availabilityStatus === 'string' &&
                data.availabilityStatus.trim().length >= 2
                  ? data.availabilityStatus.trim()
                  : null;

              if (cloudMallName && cloudMallName.toUpperCase().includes('RETAIL PARK')) {
                setContent((prev) => ({
                  ...prev,
                  mall: {
                    ...prev.mall,
                    name: cloudMallName,
                    tagline: cloudTagline || prev.mall.tagline,
                  },
                }));
                setSyncStatus('firestore-synced');
              }
            }
          },
          () => {
            // Optional sync silently stays on static JSON primary when offline or unseeded
          },
        );
      })
      .catch(() => {
        // Stay on static JSON primary
      });

    return () => {
      active = false;
      if (unsubDoc) unsubDoc();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setSyncNotice('Signed in. Owner overrides can now sync to Firestore.');
    } catch (err) {
      setSyncNotice(err instanceof Error ? err.message : 'Sign-in cancelled.');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setSyncNotice('Signed out. Viewing static JSON portfolio.');
  }, []);

  const updateMallHeaderOverride = useCallback(
    async (mallName: string, tagline: string) => {
      const cleanName = mallName.trim().slice(0, 80);
      const cleanTagline = tagline.trim().slice(0, 60);
      if (cleanName.length < 2 || cleanTagline.length < 2) {
        setSyncNotice('Mall name and tagline must each be at least 2 characters.');
        return;
      }

      // Immediate local state update
      setContent((prev) => ({
        ...prev,
        mall: { ...prev.mall, name: cleanName, tagline: cleanTagline },
      }));

      if (!user || !isAdmin) {
        setSyncNotice('Applied as local preview. Sign in as owner to persist to Firestore.');
        return;
      }

      setIsSyncing(true);
      setSyncNotice(null);
      try {
        const profileRef = doc(db, 'portfolios', PORTFOLIO_DOC_ID);
        await setDoc(
          profileRef,
          {
            mallName: cleanName,
            managerName: BASE_CONTENT.profile.fullName,
            title: BASE_CONTENT.profile.title,
            locationRegion: BASE_CONTENT.profile.relocation,
            bio: BASE_CONTENT.profile.summary.slice(0, 580),
            yearsExperience: 2,
            onTimeDeliveryRate: 100,
            budgetAccuracyRate: 100,
            availabilityStatus: cleanTagline,
            linkedinHandle: BASE_CONTENT.profile.linkedinDisplay,
            portfolioUrl: BASE_CONTENT.mall.deployUrl,
            skills: BASE_CONTENT.profile.technicalSkills.slice(0, 8).map((name) => ({
              name,
              category: 'Fit-Out Delivery',
            })),
            isPublished: true,
            ownerId: user.uid,
            updatedAt: serverTimestamp(),
          },
          { merge: false },
        );
        setSyncStatus('firestore-synced');
        setSyncNotice('Synced live to Firestore.');
      } catch (err) {
        console.error(
          'Optional Firestore sync failed:',
          OperationType.WRITE,
          `portfolios/${PORTFOLIO_DOC_ID}`,
          err,
        );
        setSyncNotice('Saved locally. Cloud sync rejected by rules or network.');
      } finally {
        setIsSyncing(false);
      }
    },
    [isAdmin, user],
  );

  return {
    content,
    syncStatus,
    user,
    isAdmin,
    isSyncing,
    syncNotice,
    signInWithGoogle,
    signOutUser,
    updateMallHeaderOverride,
  };
}
