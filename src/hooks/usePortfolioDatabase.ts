import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PORTFOLIO_DOC_ID,
  testFirestoreConnection,
} from '../firebase/firebase';
import {
  SEED_CAREER_MILESTONES,
  SEED_CERTIFICATIONS,
  SEED_PORTFOLIO_PROFILE,
  SEED_STORE_PROJECTS,
} from '../data/seedPortfolio';
import type {
  CareerMilestone,
  Certification,
  PortfolioProfile,
  StoreProject,
} from '../types/portfolio';
import { sanitizeSlugId } from '../utils/portfolioMetrics';

export type SyncSource = 'connecting' | 'firestore-live' | 'seed-preview' | 'offline-fallback';

export interface PortfolioDatabaseState {
  profile: PortfolioProfile;
  projects: StoreProject[];
  certifications: Certification[];
  milestones: CareerMilestone[];
  syncSource: SyncSource;
  hasCloudData: boolean;
  lastSyncedAt: string | null;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  busyAction: string | null;
  actionMessage: string | null;
  actionError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  seedCloudDatabase: () => Promise<void>;
  saveProfile: (next: PortfolioProfile) => Promise<boolean>;
  saveStoreProject: (project: StoreProject, isNew: boolean) => Promise<boolean>;
  deleteStoreProject: (projectId: string) => Promise<boolean>;
  saveCertification: (cert: Certification, isNew: boolean) => Promise<boolean>;
  deleteCertification: (certId: string) => Promise<boolean>;
  submitInquiry: (input: {
    senderName: string;
    organization: string;
    projectType: string;
    message: string;
  }) => Promise<boolean>;
  clearMessages: () => void;
}

export function usePortfolioDatabase(): PortfolioDatabaseState {
  const [profile, setProfile] = useState<PortfolioProfile>(SEED_PORTFOLIO_PROFILE);
  const [projects, setProjects] = useState<StoreProject[]>(SEED_STORE_PROJECTS);
  const [certifications, setCertifications] = useState<Certification[]>(SEED_CERTIFICATIONS);
  const [milestones, setMilestones] = useState<CareerMilestone[]>(SEED_CAREER_MILESTONES);

  const [syncSource, setSyncSource] = useState<SyncSource>('connecting');
  const [hasCloudData, setHasCloudData] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const clearMessages = useCallback(() => {
    setActionMessage(null);
    setActionError(null);
  }, []);

  // Validate Firestore connectivity once at startup
  useEffect(() => {
    let active = true;
    testFirestoreConnection().then((ok) => {
      if (!active) return;
      if (!ok) {
        setSyncSource('offline-fallback');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Track Firebase Auth state and admin verification
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const verifiedEmail =
        currentUser.emailVerified &&
        currentUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (verifiedEmail) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdmin(currentUser.emailVerified && adminDoc.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Real-time Firestore synchronization via onSnapshot
  useEffect(() => {
    const profileRef = doc(db, 'portfolios', PORTFOLIO_DOC_ID);
    const unsubProfile = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Omit<PortfolioProfile, 'id'>;
          setProfile({ id: snap.id, ...data });
          setHasCloudData(true);
          setSyncSource('firestore-live');
          setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } else {
          setHasCloudData(false);
          setSyncSource((prev) => (prev === 'offline-fallback' ? prev : 'seed-preview'));
        }
      },
      (error) => {
        // Keep seed preview functional while surfacing structured error logs
        console.warn('Portfolio profile snapshot warning:', error.message);
        setSyncSource('seed-preview');
      },
    );

    const projectsQuery = query(
      collection(db, 'storeProjects'),
      where('isPublished', '==', true),
    );
    const unsubProjects = onSnapshot(
      projectsQuery,
      (snap) => {
        if (!snap.empty) {
          const loaded = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<StoreProject, 'id'>) }))
            .sort((a, b) => a.baySlot.localeCompare(b.baySlot));
          setProjects(loaded);
          setHasCloudData(true);
          setSyncSource('firestore-live');
          setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }
      },
      (error) => {
        console.warn('Store projects snapshot warning:', error.message);
      },
    );

    const certsQuery = query(
      collection(db, 'certifications'),
      where('isPublished', '==', true),
    );
    const unsubCerts = onSnapshot(
      certsQuery,
      (snap) => {
        if (!snap.empty) {
          const loaded = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Certification, 'id'>) }))
            .sort((a, b) => b.issueYear - a.issueYear);
          setCertifications(loaded);
        }
      },
      (error) => {
        console.warn('Certifications snapshot warning:', error.message);
      },
    );

    const milestonesQuery = query(
      collection(db, 'careerMilestones'),
      where('isPublished', '==', true),
    );
    const unsubMilestones = onSnapshot(
      milestonesQuery,
      (snap) => {
        if (!snap.empty) {
          const loaded = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<CareerMilestone, 'id'>) }))
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setMilestones(loaded);
        }
      },
      (error) => {
        console.warn('Career milestones snapshot warning:', error.message);
      },
    );

    return () => {
      unsubProfile();
      unsubProjects();
      unsubCerts();
      unsubMilestones();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    clearMessages();
    setBusyAction('auth');
    try {
      await signInWithPopup(auth, googleProvider);
      setActionMessage('Signed in with Google.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusyAction(null);
    }
  }, [clearMessages]);

  const signOutUser = useCallback(async () => {
    clearMessages();
    setBusyAction('auth');
    try {
      await signOut(auth);
      setActionMessage('Signed out.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setBusyAction(null);
    }
  }, [clearMessages]);

  const seedCloudDatabase = useCallback(async () => {
    clearMessages();
    if (!user || !isAdmin) {
      setActionError('Sign in with the verified portfolio owner Google account to initialize Firestore.');
      return;
    }
    setBusyAction('seed');
    try {
      const uid = user.uid;
      // 1. Create parent portfolio profile first so relational exists() checks succeed
      const profilePath = `portfolios/${PORTFOLIO_DOC_ID}`;
      try {
        await setDoc(doc(db, 'portfolios', PORTFOLIO_DOC_ID), {
          mallName: profile.mallName.trim().slice(0, 80),
          managerName: profile.managerName.trim().slice(0, 80),
          title: profile.title.trim().slice(0, 100),
          locationRegion: profile.locationRegion.trim().slice(0, 80),
          bio: profile.bio.trim().slice(0, 600),
          yearsExperience: Number(profile.yearsExperience),
          onTimeDeliveryRate: Number(profile.onTimeDeliveryRate),
          budgetAccuracyRate: Number(profile.budgetAccuracyRate),
          availabilityStatus: profile.availabilityStatus.trim().slice(0, 60),
          linkedinHandle: profile.linkedinHandle.trim().slice(0, 120),
          portfolioUrl: profile.portfolioUrl.trim().slice(0, 160),
          skills: profile.skills.slice(0, 24),
          isPublished: true,
          ownerId: uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, profilePath);
      }

      // 2. Batch write all store projects, certifications, and milestones
      const batch = writeBatch(db);
      for (const proj of projects) {
        batch.set(doc(db, 'storeProjects', proj.id), {
          portfolioId: PORTFOLIO_DOC_ID,
          baySlot: proj.baySlot,
          storeName: proj.storeName.trim().slice(0, 80),
          brandCategory: proj.brandCategory.trim().slice(0, 60),
          mallLocation: proj.mallLocation.trim().slice(0, 100),
          areaSqm: Number(proj.areaSqm),
          durationWeeks: Number(proj.durationWeeks),
          capexUsdMillions: Number(proj.capexUsdMillions),
          ceilingHeightM: Number(proj.ceilingHeightM),
          lightingDensityWm2: Number(proj.lightingDensityWm2),
          scheduleVarianceDays: Number(proj.scheduleVarianceDays),
          sustainabilityRating: proj.sustainabilityRating.trim().slice(0, 40),
          completionYear: Number(proj.completionYear),
          accentHex: proj.accentHex,
          facadeStyle: proj.facadeStyle,
          scopeSummary: proj.scopeSummary.trim().slice(0, 500),
          mepSpecs: proj.mepSpecs.trim().slice(0, 320),
          millworkSpecs: proj.millworkSpecs.trim().slice(0, 320),
          renderImageUrl: proj.renderImageUrl.trim().slice(0, 250),
          isPublished: true,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const cert of certifications) {
        batch.set(doc(db, 'certifications', cert.id), {
          portfolioId: PORTFOLIO_DOC_ID,
          code: cert.code.trim().slice(0, 24),
          title: cert.title.trim().slice(0, 120),
          issuer: cert.issuer.trim().slice(0, 100),
          credentialId: cert.credentialId.trim().slice(0, 60),
          issueYear: Number(cert.issueYear),
          status: cert.status,
          isPublished: true,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const ms of milestones) {
        batch.set(doc(db, 'careerMilestones', ms.id), {
          portfolioId: PORTFOLIO_DOC_ID,
          role: ms.role.trim().slice(0, 100),
          organization: ms.organization.trim().slice(0, 100),
          period: ms.period.trim().slice(0, 40),
          location: ms.location.trim().slice(0, 80),
          portfolioManagedUsd: ms.portfolioManagedUsd.trim().slice(0, 40),
          highlight: ms.highlight.trim().slice(0, 320),
          sortOrder: Number(ms.sortOrder),
          isPublished: true,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'batch/seed');
      }

      setActionMessage('Resume and 6-store portfolio synchronized to live Firestore database.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Database sync failed.');
    } finally {
      setBusyAction(null);
    }
  }, [certifications, clearMessages, isAdmin, milestones, profile, projects, user]);

  const saveProfile = useCallback(
    async (next: PortfolioProfile): Promise<boolean> => {
      clearMessages();
      if (!user || !isAdmin) {
        // Local session preview update so visitors can test real-time 3D Mall Archway sync
        setProfile(next);
        setActionMessage('Updated in session preview. Sign in as owner to persist to Cloud Firestore.');
        return true;
      }

      setBusyAction('profile');
      const docPath = `portfolios/${PORTFOLIO_DOC_ID}`;
      try {
        const ref = doc(db, 'portfolios', PORTFOLIO_DOC_ID);
        const payload = {
          mallName: next.mallName.trim().slice(0, 80),
          managerName: next.managerName.trim().slice(0, 80),
          title: next.title.trim().slice(0, 100),
          locationRegion: next.locationRegion.trim().slice(0, 80),
          bio: next.bio.trim().slice(0, 600),
          yearsExperience: Number(next.yearsExperience),
          onTimeDeliveryRate: Number(next.onTimeDeliveryRate),
          budgetAccuracyRate: Number(next.budgetAccuracyRate),
          availabilityStatus: next.availabilityStatus.trim().slice(0, 60),
          linkedinHandle: next.linkedinHandle.trim().slice(0, 120),
          portfolioUrl: next.portfolioUrl.trim().slice(0, 160),
          skills: next.skills.slice(0, 24),
          isPublished: true,
          ownerId: user.uid,
          updatedAt: serverTimestamp(),
        };
        if (hasCloudData) {
          await updateDoc(ref, {
            mallName: payload.mallName,
            managerName: payload.managerName,
            title: payload.title,
            locationRegion: payload.locationRegion,
            bio: payload.bio,
            yearsExperience: payload.yearsExperience,
            onTimeDeliveryRate: payload.onTimeDeliveryRate,
            budgetAccuracyRate: payload.budgetAccuracyRate,
            availabilityStatus: payload.availabilityStatus,
            linkedinHandle: payload.linkedinHandle,
            portfolioUrl: payload.portfolioUrl,
            skills: payload.skills,
            isPublished: true,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, payload);
        }
        setProfile({ ...next, ownerId: user.uid });
        setActionMessage('Portfolio identity synced live to Firestore.');
        return true;
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        } catch (wrapped) {
          setActionError(wrapped instanceof Error ? wrapped.message : 'Unable to save profile.');
        }
        return false;
      } finally {
        setBusyAction(null);
      }
    },
    [clearMessages, hasCloudData, isAdmin, user],
  );

  const saveStoreProject = useCallback(
    async (project: StoreProject, isNew: boolean): Promise<boolean> => {
      clearMessages();
      const targetId = isNew ? sanitizeSlugId(project.storeName, 'store') : project.id;
      const prepared: StoreProject = {
        ...project,
        id: targetId,
        portfolioId: PORTFOLIO_DOC_ID,
        isPublished: true,
      };

      if (!user || !isAdmin) {
        setProjects((prev) => {
          const filtered = prev.filter((p) => p.id !== targetId);
          return [...filtered, prepared].sort((a, b) => a.baySlot.localeCompare(b.baySlot));
        });
        setActionMessage('Updated store node in session preview. Sign in as owner to persist to Cloud Firestore.');
        return true;
      }

      setBusyAction('project');
      const docPath = `storeProjects/${targetId}`;
      try {
        if (!hasCloudData) {
          await seedCloudDatabase();
        }
        const ref = doc(db, 'storeProjects', targetId);
        if (isNew) {
          await setDoc(ref, {
            portfolioId: PORTFOLIO_DOC_ID,
            baySlot: prepared.baySlot,
            storeName: prepared.storeName.trim().slice(0, 80),
            brandCategory: prepared.brandCategory.trim().slice(0, 60),
            mallLocation: prepared.mallLocation.trim().slice(0, 100),
            areaSqm: Number(prepared.areaSqm),
            durationWeeks: Number(prepared.durationWeeks),
            capexUsdMillions: Number(prepared.capexUsdMillions),
            ceilingHeightM: Number(prepared.ceilingHeightM),
            lightingDensityWm2: Number(prepared.lightingDensityWm2),
            scheduleVarianceDays: Number(prepared.scheduleVarianceDays),
            sustainabilityRating: prepared.sustainabilityRating.trim().slice(0, 40),
            completionYear: Number(prepared.completionYear),
            accentHex: prepared.accentHex,
            facadeStyle: prepared.facadeStyle,
            scopeSummary: prepared.scopeSummary.trim().slice(0, 500),
            mepSpecs: prepared.mepSpecs.trim().slice(0, 320),
            millworkSpecs: prepared.millworkSpecs.trim().slice(0, 320),
            renderImageUrl: prepared.renderImageUrl.trim().slice(0, 250),
            isPublished: true,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            baySlot: prepared.baySlot,
            storeName: prepared.storeName.trim().slice(0, 80),
            brandCategory: prepared.brandCategory.trim().slice(0, 60),
            mallLocation: prepared.mallLocation.trim().slice(0, 100),
            areaSqm: Number(prepared.areaSqm),
            durationWeeks: Number(prepared.durationWeeks),
            capexUsdMillions: Number(prepared.capexUsdMillions),
            ceilingHeightM: Number(prepared.ceilingHeightM),
            lightingDensityWm2: Number(prepared.lightingDensityWm2),
            scheduleVarianceDays: Number(prepared.scheduleVarianceDays),
            sustainabilityRating: prepared.sustainabilityRating.trim().slice(0, 40),
            completionYear: Number(prepared.completionYear),
            accentHex: prepared.accentHex,
            facadeStyle: prepared.facadeStyle,
            scopeSummary: prepared.scopeSummary.trim().slice(0, 500),
            mepSpecs: prepared.mepSpecs.trim().slice(0, 320),
            millworkSpecs: prepared.millworkSpecs.trim().slice(0, 320),
            renderImageUrl: prepared.renderImageUrl.trim().slice(0, 250),
            isPublished: true,
            updatedAt: serverTimestamp(),
          });
        }
        setActionMessage(`Store node "${prepared.storeName}" synced live to Firestore.`);
        return true;
      } catch (err) {
        try {
          handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, docPath);
        } catch (wrapped) {
          setActionError(wrapped instanceof Error ? wrapped.message : 'Unable to save store project.');
        }
        return false;
      } finally {
        setBusyAction(null);
      }
    },
    [clearMessages, hasCloudData, isAdmin, seedCloudDatabase, user],
  );

  const deleteStoreProject = useCallback(
    async (projectId: string): Promise<boolean> => {
      clearMessages();
      if (!user || !isAdmin) {
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
        setActionMessage('Removed store node in session preview.');
        return true;
      }
      setBusyAction('project');
      const docPath = `storeProjects/${projectId}`;
      try {
        await deleteDoc(doc(db, 'storeProjects', projectId));
        setActionMessage('Store project removed from Firestore.');
        return true;
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.DELETE, docPath);
        } catch (wrapped) {
          setActionError(wrapped instanceof Error ? wrapped.message : 'Unable to delete store project.');
        }
        return false;
      } finally {
        setBusyAction(null);
      }
    },
    [clearMessages, isAdmin, user],
  );

  const saveCertification = useCallback(
    async (cert: Certification, isNew: boolean): Promise<boolean> => {
      clearMessages();
      const targetId = isNew ? sanitizeSlugId(cert.code, 'cert') : cert.id;
      const prepared: Certification = {
        ...cert,
        id: targetId,
        portfolioId: PORTFOLIO_DOC_ID,
        isPublished: true,
      };

      if (!user || !isAdmin) {
        setCertifications((prev) => [prepared, ...prev.filter((c) => c.id !== targetId)]);
        setActionMessage('Updated certification in session preview. Sign in as owner to persist to Firestore.');
        return true;
      }

      setBusyAction('cert');
      const docPath = `certifications/${targetId}`;
      try {
        if (!hasCloudData) {
          await seedCloudDatabase();
        }
        const ref = doc(db, 'certifications', targetId);
        if (isNew) {
          await setDoc(ref, {
            portfolioId: PORTFOLIO_DOC_ID,
            code: prepared.code.trim().slice(0, 24),
            title: prepared.title.trim().slice(0, 120),
            issuer: prepared.issuer.trim().slice(0, 100),
            credentialId: prepared.credentialId.trim().slice(0, 60),
            issueYear: Number(prepared.issueYear),
            status: prepared.status,
            isPublished: true,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            code: prepared.code.trim().slice(0, 24),
            title: prepared.title.trim().slice(0, 120),
            issuer: prepared.issuer.trim().slice(0, 100),
            credentialId: prepared.credentialId.trim().slice(0, 60),
            issueYear: Number(prepared.issueYear),
            status: prepared.status,
            isPublished: true,
            updatedAt: serverTimestamp(),
          });
        }
        setActionMessage(`Certification "${prepared.code}" synced live to Firestore.`);
        return true;
      } catch (err) {
        try {
          handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, docPath);
        } catch (wrapped) {
          setActionError(wrapped instanceof Error ? wrapped.message : 'Unable to save certification.');
        }
        return false;
      } finally {
        setBusyAction(null);
      }
    },
    [clearMessages, hasCloudData, isAdmin, seedCloudDatabase, user],
  );

  const deleteCertification = useCallback(
    async (certId: string): Promise<boolean> => {
      clearMessages();
      if (!user || !isAdmin) {
        setCertifications((prev) => prev.filter((c) => c.id !== certId));
        setActionMessage('Removed certification in session preview.');
        return true;
      }
      setBusyAction('cert');
      const docPath = `certifications/${certId}`;
      try {
        await deleteDoc(doc(db, 'certifications', certId));
        setActionMessage('Certification deleted from Firestore.');
        return true;
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.DELETE, docPath);
        } catch (wrapped) {
          setActionError(wrapped instanceof Error ? wrapped.message : 'Unable to delete certification.');
        }
        return false;
      } finally {
        setBusyAction(null);
      }
    },
    [clearMessages, isAdmin, user],
  );

  const submitInquiry = useCallback(
    async (input: {
      senderName: string;
      organization: string;
      projectType: string;
      message: string;
    }): Promise<boolean> => {
      clearMessages();
      if (!user || !user.emailVerified) {
        setActionError('Please sign in with Google to submit a verified project inquiry directly to the database.');
        return false;
      }
      setBusyAction('inquiry');
      const inquiryId = sanitizeSlugId(input.organization, 'inq');
      const docPath = `inquiries/${inquiryId}`;
      try {
        await setDoc(doc(db, 'inquiries', inquiryId), {
          portfolioId: PORTFOLIO_DOC_ID,
          senderUid: user.uid,
          senderName: input.senderName.trim().slice(0, 80),
          organization: input.organization.trim().slice(0, 100),
          projectType: input.projectType.trim().slice(0, 60),
          message: input.message.trim().slice(0, 800),
          status: 'new',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setActionMessage('Project inquiry logged directly to the portfolio database.');
        return true;
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        } catch (wrapped) {
          setActionError(wrapped instanceof Error ? wrapped.message : 'Unable to submit inquiry.');
        }
        return false;
      } finally {
        setBusyAction(null);
      }
    },
    [clearMessages, user],
  );

  return {
    profile,
    projects,
    certifications,
    milestones,
    syncSource,
    hasCloudData,
    lastSyncedAt,
    user,
    authReady,
    isAdmin,
    busyAction,
    actionMessage,
    actionError,
    signInWithGoogle,
    signOutUser,
    seedCloudDatabase,
    saveProfile,
    saveStoreProject,
    deleteStoreProject,
    saveCertification,
    deleteCertification,
    submitInquiry,
    clearMessages,
  };
}
