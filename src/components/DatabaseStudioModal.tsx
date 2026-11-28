import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  Building2,
  Cloud,
  Database,
  LogIn,
  LogOut,
  Plus,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BaySlot,
  Certification,
  FacadeStyle,
  PortfolioProfile,
  StoreProject,
} from '../types/portfolio';
import type { SyncSource } from '../hooks/usePortfolioDatabase';
import {
  BAY_SLOTS,
  validateCertificationInput,
  validateProfileInput,
  validateStoreProjectInput,
} from '../utils/portfolioMetrics';

interface DatabaseStudioModalProps {
  open: boolean;
  initialTab?: 'profile' | 'stores' | 'certifications';
  initialEditingProject?: StoreProject | null;
  profile: PortfolioProfile;
  projects: StoreProject[];
  certifications: Certification[];
  syncSource: SyncSource;
  hasCloudData: boolean;
  lastSyncedAt: string | null;
  userEmail: string | null;
  isAdmin: boolean;
  busyAction: string | null;
  actionMessage: string | null;
  actionError: string | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSeedCloud: () => Promise<void>;
  onSaveProfile: (next: PortfolioProfile) => Promise<boolean>;
  onSaveStore: (project: StoreProject, isNew: boolean) => Promise<boolean>;
  onDeleteStore: (projectId: string) => Promise<boolean>;
  onSaveCertification: (cert: Certification, isNew: boolean) => Promise<boolean>;
  onDeleteCertification: (certId: string) => Promise<boolean>;
}

const FACADE_STYLES: Array<{ value: FacadeStyle; label: string }> = [
  { value: 'travertine-fluted', label: 'Fluted Roman Travertine' },
  { value: 'limestone-arch', label: 'Monolithic Limestone Arch' },
  { value: 'basalt-oak', label: 'Honed Basalt & Ribbed Oak' },
  { value: 'steel-onyx', label: 'Brushed Steel & Backlit Onyx' },
  { value: 'walnut-acoustic', label: 'Slatted Walnut Acoustic' },
  { value: 'marble-bronze', label: 'Carrara Marble & Bronze' },
];

export function DatabaseStudioModal({
  open,
  initialTab = 'profile',
  initialEditingProject = null,
  profile,
  projects,
  certifications,
  syncSource,
  hasCloudData,
  lastSyncedAt,
  userEmail,
  isAdmin,
  busyAction,
  actionMessage,
  actionError,
  onClose,
  onSignIn,
  onSignOut,
  onSeedCloud,
  onSaveProfile,
  onSaveStore,
  onDeleteStore,
  onSaveCertification,
  onDeleteCertification,
}: DatabaseStudioModalProps) {
  const [tab, setTab] = useState<'profile' | 'stores' | 'certifications'>(initialTab);

  // Profile form state
  const [profileForm, setProfileForm] = useState<PortfolioProfile>(profile);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

  // Store editor state
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    initialEditingProject?.id || projects[0]?.id || '',
  );
  const [isNewStore, setIsNewStore] = useState(false);
  const [storeForm, setStoreForm] = useState<StoreProject>(
    initialEditingProject || projects[0],
  );
  const [storeErrors, setStoreErrors] = useState<Record<string, string>>({});

  // Certification creator state
  const [certCode, setCertCode] = useState('');
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certCredId, setCertCredId] = useState('');
  const [certYear, setCertYear] = useState(2026);
  const [certStatus, setCertStatus] = useState<'Active' | 'Renewed' | 'In Progress'>('Active');
  const [certErrors, setCertErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setProfileForm(profile);
    if (initialEditingProject) {
      setSelectedStoreId(initialEditingProject.id);
      setStoreForm(initialEditingProject);
      setIsNewStore(false);
    } else if (projects.length > 0) {
      const existing = projects.find((p) => p.id === selectedStoreId) || projects[0];
      setSelectedStoreId(existing.id);
      setStoreForm(existing);
      setIsNewStore(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, initialEditingProject]);

  if (!open) return null;

  const syncLabel =
    syncSource === 'firestore-live'
      ? `Cloud Firestore Live${lastSyncedAt ? ` · Synced ${lastSyncedAt}` : ''}`
      : syncSource === 'offline-fallback'
        ? 'Offline Fallback Mode'
        : 'Real-Time Preview · Ready to Sync to Firestore';

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = validateProfileInput(profileForm);
    setProfileErrors(res.errors);
    if (!res.valid) return;
    await onSaveProfile(profileForm);
  };

  const handleSelectStoreToEdit = (project: StoreProject) => {
    setIsNewStore(false);
    setSelectedStoreId(project.id);
    setStoreForm(project);
    setStoreErrors({});
  };

  const handleStartNewStore = () => {
    const usedSlots = new Set(projects.map((p) => p.baySlot));
    const freeSlot: BaySlot =
      BAY_SLOTS.find((slot) => !usedSlots.has(slot)) || 'bay-6';
    setIsNewStore(true);
    setSelectedStoreId('new');
    setStoreErrors({});
    setStoreForm({
      id: 'new',
      portfolioId: 'main',
      baySlot: freeSlot,
      storeName: '',
      brandCategory: 'Luxury Retail Flagship',
      mallLocation: freeSlot.startsWith('bay-1') || freeSlot.startsWith('bay-2') || freeSlot.startsWith('bay-3')
        ? 'West Promenade'
        : 'East Promenade',
      areaSqm: 320,
      durationWeeks: 14,
      capexUsdMillions: 2.1,
      ceilingHeightM: 5.2,
      lightingDensityWm2: 14.0,
      scheduleVarianceDays: -2,
      sustainabilityRating: 'LEED Gold ID+C',
      completionYear: 2026,
      accentHex: '#b38d54',
      facadeStyle: 'travertine-fluted',
      scopeSummary: '',
      mepSpecs: '',
      millworkSpecs: '',
      renderImageUrl: '',
      isPublished: true,
      ownerId: profile.ownerId,
    });
  };

  const handleStoreSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storeForm) return;
    const res = validateStoreProjectInput(storeForm);
    setStoreErrors(res.errors);
    if (!res.valid) return;
    const ok = await onSaveStore(storeForm, isNewStore);
    if (ok && isNewStore) {
      setIsNewStore(false);
    }
  };

  const handleCertSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = validateCertificationInput({
      code: certCode,
      title: certTitle,
      issuer: certIssuer,
      credentialId: certCredId,
      issueYear: certYear,
    });
    setCertErrors(res.errors);
    if (!res.valid) return;

    const ok = await onSaveCertification(
      {
        id: 'new',
        portfolioId: 'main',
        code: certCode,
        title: certTitle,
        issuer: certIssuer,
        credentialId: certCredId,
        issueYear: certYear,
        status: certStatus,
        isPublished: true,
        ownerId: profile.ownerId,
      },
      true,
    );
    if (ok) {
      setCertCode('');
      setCertTitle('');
      setCertIssuer('');
      setCertCredId('');
      setCertErrors({});
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-studio-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#f8f5ef] text-[#181715] border border-[#181715]/20 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#f2ede4] border-b border-[#181715]/12 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#635e56]">
              <Database className="w-3.5 h-3.5 text-[#9c7840]" aria-hidden="true" />
              <span>{syncLabel}</span>
            </div>
            <h2 id="db-studio-title" className="font-display text-2xl font-semibold text-[#181715]">
              Resume &amp; Portfolio Database Studio
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {userEmail ? (
              <>
                <span className="text-xs text-[#4a4640] hidden sm:inline">
                  {userEmail} {isAdmin ? '(Owner)' : '(Guest)'}
                </span>
                {isAdmin && !hasCloudData && (
                  <button
                    type="button"
                    onClick={onSeedCloud}
                    disabled={busyAction === 'seed'}
                    className="px-3.5 py-2 bg-[#7c5e2f] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#664c24] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{busyAction === 'seed' ? 'Syncing...' : 'Seed Live Firestore'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-3 py-2 border border-[#181715]/20 bg-white text-xs font-medium flex items-center gap-1.5 hover:bg-[#181715] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={busyAction === 'auth'}
                className="px-3.5 py-2 bg-[#181715] text-[#f8f5ef] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#2c2824] transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In as Owner</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close portfolio database studio"
              className="h-9 w-9 border border-[#181715]/20 bg-white flex items-center justify-center hover:bg-[#181715] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Database collections"
          className="flex items-center gap-2 px-6 pt-2 border-b border-[#181715]/10 bg-[#f8f5ef]"
        >
          {(
            [
              { id: 'profile', label: 'Mall & Resume Identity', icon: Building2 },
              { id: 'stores', label: `Store Nodes (${projects.length})`, icon: Store },
              { id: 'certifications', label: `Certifications (${certifications.length})`, icon: Award },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                tab === id
                  ? 'border-[#181715] text-[#181715]'
                  : 'border-transparent text-[#635e56] hover:text-[#181715]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Feedback Banner */}
        {(actionMessage || actionError) && (
          <div
            className={`px-6 py-2.5 text-xs font-medium border-b ${
              actionError
                ? 'bg-[#fef2f2] text-[#991b1b] border-[#fecaca]'
                : 'bg-[#f0fdf4] text-[#166534] border-[#bbf7d0]'
            }`}
          >
            {actionError || actionMessage}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto arch-scroll p-6">
          {tab === 'profile' && (
            <form onSubmit={handleProfileSubmit} className="space-y-4 max-w-2xl" noValidate>
              <p className="text-xs text-[#5d5851]">
                Updating the Mall / Resume Name immediately updates the illuminated 3D Atrium
                Archway signboard and navigation header across all connected clients.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-mall" className="block text-xs font-semibold text-[#302d28] mb-1">
                    Mall Name (= Resume Name)
                  </label>
                  <input
                    id="prof-mall"
                    type="text"
                    value={profileForm.mallName}
                    onChange={(e) => setProfileForm({ ...profileForm, mallName: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                  />
                  {profileErrors.mallName && (
                    <p className="text-xs text-[#b91c1c] mt-1">{profileErrors.mallName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-[#302d28] mb-1">
                    Project Manager Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={profileForm.managerName}
                    onChange={(e) => setProfileForm({ ...profileForm, managerName: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                  />
                  {profileErrors.managerName && (
                    <p className="text-xs text-[#b91c1c] mt-1">{profileErrors.managerName}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-title" className="block text-xs font-semibold text-[#302d28] mb-1">
                    Executive Title
                  </label>
                  <input
                    id="prof-title"
                    type="text"
                    value={profileForm.title}
                    onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                  />
                  {profileErrors.title && (
                    <p className="text-xs text-[#b91c1c] mt-1">{profileErrors.title}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="prof-region" className="block text-xs font-semibold text-[#302d28] mb-1">
                    Location &amp; Market Region
                  </label>
                  <input
                    id="prof-region"
                    type="text"
                    value={profileForm.locationRegion}
                    onChange={(e) => setProfileForm({ ...profileForm, locationRegion: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                  />
                  {profileErrors.locationRegion && (
                    <p className="text-xs text-[#b91c1c] mt-1">{profileErrors.locationRegion}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label htmlFor="prof-yrs" className="block text-xs font-semibold text-[#302d28] mb-1">
                    Years Experience
                  </label>
                  <input
                    id="prof-yrs"
                    type="number"
                    value={profileForm.yearsExperience}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, yearsExperience: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tech bg-white border border-[#181715]/20"
                  />
                </div>
                <div>
                  <label htmlFor="prof-ontime" className="block text-xs font-semibold text-[#302d28] mb-1">
                    On-Time Rate (%)
                  </label>
                  <input
                    id="prof-ontime"
                    type="number"
                    value={profileForm.onTimeDeliveryRate}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, onTimeDeliveryRate: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tech bg-white border border-[#181715]/20"
                  />
                </div>
                <div>
                  <label htmlFor="prof-budget" className="block text-xs font-semibold text-[#302d28] mb-1">
                    Budget Accuracy (%)
                  </label>
                  <input
                    id="prof-budget"
                    type="number"
                    value={profileForm.budgetAccuracyRate}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, budgetAccuracyRate: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tech bg-white border border-[#181715]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prof-bio" className="block text-xs font-semibold text-[#302d28] mb-1">
                  Executive Resume Summary
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                />
                {profileErrors.bio && (
                  <p className="text-xs text-[#b91c1c] mt-1">{profileErrors.bio}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={busyAction === 'profile'}
                className="px-5 py-2.5 bg-[#181715] text-[#f8f5ef] text-xs font-semibold hover:bg-[#2d2924] transition-colors disabled:opacity-50"
              >
                {busyAction === 'profile' ? 'Saving...' : 'Sync Mall & Resume Identity'}
              </button>
            </form>
          )}

          {tab === 'stores' && storeForm && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Store Nodes List */}
              <div className="md:col-span-4 space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#5d5851]">3D Galleria Bays</span>
                  <button
                    type="button"
                    onClick={handleStartNewStore}
                    className="px-2.5 py-1 bg-[#181715] text-white text-xs font-medium flex items-center gap-1 hover:bg-[#2f2b25]"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Add Node</span>
                  </button>
                </div>

                {projects.map((p) => {
                  const active = !isNewStore && selectedStoreId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectStoreToEdit(p)}
                      className={`w-full text-left px-3.5 py-2.5 border transition-colors ${
                        active
                          ? 'bg-[#181715] text-[#f8f5ef] border-[#181715]'
                          : 'bg-white text-[#181715] border-[#181715]/15 hover:border-[#9c7840]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{p.storeName}</span>
                        <span className="font-mono-tech text-[11px] opacity-75 uppercase">
                          {p.baySlot}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-75 mt-0.5 font-mono-tech">
                        {p.areaSqm} m² · ${p.capexUsdMillions}M · {p.durationWeeks}w
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Store Project Form */}
              <form onSubmit={handleStoreSubmit} className="md:col-span-8 space-y-3.5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="st-name" className="block text-xs font-semibold text-[#302d28] mb-1">
                      Store / Flagship Name
                    </label>
                    <input
                      id="st-name"
                      type="text"
                      value={storeForm.storeName}
                      onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                    />
                    {storeErrors.storeName && (
                      <p className="text-xs text-[#b91c1c] mt-1">{storeErrors.storeName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="st-cat" className="block text-xs font-semibold text-[#302d28] mb-1">
                      Retail Category
                    </label>
                    <input
                      id="st-cat"
                      type="text"
                      value={storeForm.brandCategory}
                      onChange={(e) => setStoreForm({ ...storeForm, brandCategory: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                    />
                    {storeErrors.brandCategory && (
                      <p className="text-xs text-[#b91c1c] mt-1">{storeErrors.brandCategory}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="st-bay" className="block text-xs font-semibold text-[#302d28] mb-1">
                      3D Mall Bay Slot
                    </label>
                    <select
                      id="st-bay"
                      value={storeForm.baySlot}
                      onChange={(e) =>
                        setStoreForm({ ...storeForm, baySlot: e.target.value as BaySlot })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                    >
                      {BAY_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="st-facade" className="block text-xs font-semibold text-[#302d28] mb-1">
                      3D Facade Material
                    </label>
                    <select
                      id="st-facade"
                      value={storeForm.facadeStyle}
                      onChange={(e) =>
                        setStoreForm({ ...storeForm, facadeStyle: e.target.value as FacadeStyle })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                    >
                      {FACADE_STYLES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="st-loc" className="block text-xs font-semibold text-[#302d28] mb-1">
                      Mall Wing / Unit
                    </label>
                    <input
                      id="st-loc"
                      type="text"
                      value={storeForm.mallLocation}
                      onChange={(e) => setStoreForm({ ...storeForm, mallLocation: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="st-area" className="block text-xs font-semibold text-[#302d28] mb-1">
                      Area (m²)
                    </label>
                    <input
                      id="st-area"
                      type="number"
                      value={storeForm.areaSqm}
                      onChange={(e) => setStoreForm({ ...storeForm, areaSqm: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono-tech bg-white border border-[#181715]/20"
                    />
                    {storeErrors.areaSqm && (
                      <p className="text-xs text-[#b91c1c] mt-1">{storeErrors.areaSqm}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="st-wks" className="block text-xs font-semibold text-[#302d28] mb-1">
                      Weeks
                    </label>
                    <input
                      id="st-wks"
                      type="number"
                      value={storeForm.durationWeeks}
                      onChange={(e) =>
                        setStoreForm({ ...storeForm, durationWeeks: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-tech bg-white border border-[#181715]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-capex" className="block text-xs font-semibold text-[#302d28] mb-1">
                      CapEx ($M)
                    </label>
                    <input
                      id="st-capex"
                      type="number"
                      step="0.05"
                      value={storeForm.capexUsdMillions}
                      onChange={(e) =>
                        setStoreForm({ ...storeForm, capexUsdMillions: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-tech bg-white border border-[#181715]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-height" className="block text-xs font-semibold text-[#302d28] mb-1">
                      Clear H (m)
                    </label>
                    <input
                      id="st-height"
                      type="number"
                      step="0.1"
                      value={storeForm.ceilingHeightM}
                      onChange={(e) =>
                        setStoreForm({ ...storeForm, ceilingHeightM: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-tech bg-white border border-[#181715]/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="st-scope" className="block text-xs font-semibold text-[#302d28] mb-1">
                    Project Fit-Out Scope
                  </label>
                  <textarea
                    id="st-scope"
                    rows={2}
                    value={storeForm.scopeSummary}
                    onChange={(e) => setStoreForm({ ...storeForm, scopeSummary: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                  />
                  {storeErrors.scopeSummary && (
                    <p className="text-xs text-[#b91c1c] mt-1">{storeErrors.scopeSummary}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="st-mep" className="block text-xs font-semibold text-[#302d28] mb-1">
                      MEP Specifications
                    </label>
                    <textarea
                      id="st-mep"
                      rows={2}
                      value={storeForm.mepSpecs}
                      onChange={(e) => setStoreForm({ ...storeForm, mepSpecs: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                    />
                    {storeErrors.mepSpecs && (
                      <p className="text-xs text-[#b91c1c] mt-1">{storeErrors.mepSpecs}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="st-mill" className="block text-xs font-semibold text-[#302d28] mb-1">
                      Millwork &amp; Finishes
                    </label>
                    <textarea
                      id="st-mill"
                      rows={2}
                      value={storeForm.millworkSpecs}
                      onChange={(e) => setStoreForm({ ...storeForm, millworkSpecs: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20"
                    />
                    {storeErrors.millworkSpecs && (
                      <p className="text-xs text-[#b91c1c] mt-1">{storeErrors.millworkSpecs}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="submit"
                    disabled={busyAction === 'project'}
                    className="px-5 py-2.5 bg-[#181715] text-[#f8f5ef] text-xs font-semibold hover:bg-[#2c2824] transition-colors disabled:opacity-50"
                  >
                    {busyAction === 'project'
                      ? 'Syncing...'
                      : isNewStore
                        ? 'Create 3D Store Node'
                        : 'Save & Sync Store Node'}
                  </button>

                  {!isNewStore && projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteStore(storeForm.id)}
                      className="px-3.5 py-2 border border-[#b91c1c]/30 text-[#991b1b] text-xs font-medium flex items-center gap-1.5 hover:bg-[#fef2f2] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove Node</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {tab === 'certifications' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-2.5">
                {certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="p-3.5 bg-white border border-[#181715]/12 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono-tech text-[#7c5e2f] font-semibold">
                        {cert.code} · {cert.issueYear} · {cert.status}
                      </p>
                      <p className="text-sm font-semibold text-[#181715] truncate">{cert.title}</p>
                      <p className="text-xs text-[#635e56] truncate">
                        {cert.issuer} · {cert.credentialId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCertification(cert.id)}
                      aria-label={`Delete certification ${cert.code}`}
                      className="h-8 w-8 border border-[#181715]/15 text-[#635e56] hover:text-[#991b1b] hover:border-[#991b1b] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCertSubmit} className="md:col-span-5 space-y-3 bg-white p-4 border border-[#181715]/12 h-fit" noValidate>
                <h3 className="text-sm font-semibold text-[#181715]">Add Certification</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cert-code" className="block text-xs font-medium text-[#4a4640] mb-1">
                      Code
                    </label>
                    <input
                      id="cert-code"
                      type="text"
                      value={certCode}
                      onChange={(e) => setCertCode(e.target.value)}
                      placeholder="WELL AP"
                      className="w-full px-3 py-2 text-sm bg-[#f8f5ef] border border-[#181715]/20"
                    />
                    {certErrors.code && (
                      <p className="text-xs text-[#b91c1c] mt-1">{certErrors.code}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="cert-year" className="block text-xs font-medium text-[#4a4640] mb-1">
                      Year
                    </label>
                    <input
                      id="cert-year"
                      type="number"
                      value={certYear}
                      onChange={(e) => setCertYear(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono-tech bg-[#f8f5ef] border border-[#181715]/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cert-title" className="block text-xs font-medium text-[#4a4640] mb-1">
                    Full Credential Title
                  </label>
                  <input
                    id="cert-title"
                    type="text"
                    value={certTitle}
                    onChange={(e) => setCertTitle(e.target.value)}
                    placeholder="WELL Accredited Professional"
                    className="w-full px-3 py-2 text-sm bg-[#f8f5ef] border border-[#181715]/20"
                  />
                  {certErrors.title && (
                    <p className="text-xs text-[#b91c1c] mt-1">{certErrors.title}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cert-issuer" className="block text-xs font-medium text-[#4a4640] mb-1">
                    Issuing Organization
                  </label>
                  <input
                    id="cert-issuer"
                    type="text"
                    value={certIssuer}
                    onChange={(e) => setCertIssuer(e.target.value)}
                    placeholder="International WELL Building Institute"
                    className="w-full px-3 py-2 text-sm bg-[#f8f5ef] border border-[#181715]/20"
                  />
                  {certErrors.issuer && (
                    <p className="text-xs text-[#b91c1c] mt-1">{certErrors.issuer}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cert-id" className="block text-xs font-medium text-[#4a4640] mb-1">
                      Credential ID
                    </label>
                    <input
                      id="cert-id"
                      type="text"
                      value={certCredId}
                      onChange={(e) => setCertCredId(e.target.value)}
                      placeholder="IWBI-90412"
                      className="w-full px-3 py-2 text-sm font-mono-tech bg-[#f8f5ef] border border-[#181715]/20"
                    />
                    {certErrors.credentialId && (
                      <p className="text-xs text-[#b91c1c] mt-1">{certErrors.credentialId}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="cert-status" className="block text-xs font-medium text-[#4a4640] mb-1">
                      Status
                    </label>
                    <select
                      id="cert-status"
                      value={certStatus}
                      onChange={(e) =>
                        setCertStatus(e.target.value as 'Active' | 'Renewed' | 'In Progress')
                      }
                      className="w-full px-3 py-2 text-sm bg-[#f8f5ef] border border-[#181715]/20"
                    >
                      <option value="Active">Active</option>
                      <option value="Renewed">Renewed</option>
                      <option value="In Progress">In Progress</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyAction === 'cert'}
                  className="w-full px-4 py-2.5 bg-[#181715] text-[#f8f5ef] text-xs font-semibold hover:bg-[#2c2824] transition-colors disabled:opacity-50"
                >
                  {busyAction === 'cert' ? 'Syncing...' : 'Add & Sync Certification'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
