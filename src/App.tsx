import { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Square,
  Tag,
  Building2,
  FileText,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RetailParkViewport } from './components/RetailParkViewport';
import { ZoneDetailDrawer, type DrawerSelection } from './components/ZoneDetailDrawer';
import { DirectoryModal } from './components/DirectoryModal';
import { LiteModeFloorplan } from './components/LiteModeFloorplan';
import { PrintableResumeView } from './components/PrintableResumeView';
import { useRetailParkData } from './hooks/useRetailParkData';
import type { FloorLevel, ViewMode, ZoneId } from './types/retailPark';
import {
  detectRecommendedMode,
  getZoneTeleportPose,
  GUIDED_TOUR_STOPS,
  trackAnalyticsEvent,
} from './utils/mallLogic';

function getInitialViewMode(): ViewMode {
  if (typeof window === 'undefined') return '3d';
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get('mode');
  if (modeParam === 'resume') return 'resume';
  if (modeParam === 'lite') return 'lite';
  if (modeParam === '3d') return '3d';

  let hasWebGl = false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    hasWebGl = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    hasWebGl = false;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };

  return detectRecommendedMode({
    hasWebGl,
    prefersReducedMotion,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemoryGb: nav.deviceMemory,
    isMobileViewport: window.innerWidth < 768,
  });
}

function getInitialEntered(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const dataState = useRetailParkData();
  const { content } = dataState;

  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode);
  const [hasEntered, setHasEntered] = useState<boolean>(getInitialEntered);
  const [activeZone, setActiveZone] = useState<ZoneId>(() =>
    getInitialEntered() ? 'atrium' : 'facade',
  );
  const [activeFloor, setActiveFloor] = useState<FloorLevel>('ground');
  const [xrayEnabled, setXrayEnabled] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);

  const [drawerSelection, setDrawerSelection] = useState<DrawerSelection>(null);
  const [directoryOpen, setDirectoryOpen] = useState<boolean>(false);

  // KFC Interactive Slab Cross-Section state (synced between 3D mesh & case panel)
  const [kfcSlabExplode, setKfcSlabExplode] = useState<number>(0);
  const [kfcActiveLayerIdx, setKfcActiveLayerIdx] = useState<number>(2);

  // 90-Second Guided Tour state
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourPaused, setTourPaused] = useState<boolean>(false);
  const [tourStopIdx, setTourStopIdx] = useState<number>(0);

  const teleportToZone = useCallback(
    (zoneId: ZoneId, openRelatedDrawer = false) => {
      const pose = getZoneTeleportPose(zoneId);
      setActiveZone(zoneId);
      setActiveFloor(pose.floor);
      if (zoneId !== 'facade') setHasEntered(true);
      trackAnalyticsEvent('teleport_zone', { zone: zoneId });

      if (openRelatedDrawer) {
        const matchedStore = content.stores.find((s) => s.zoneId === zoneId);
        if (matchedStore) {
          setDrawerSelection({ type: 'store', storeId: matchedStore.id });
          if (matchedStore.isFlagship) setKfcSlabExplode(1);
          return;
        }
        const matchedExp = content.experienceAnchors.find((e) => e.zoneId === zoneId);
        if (matchedExp) {
          setDrawerSelection({ type: 'experience', expId: matchedExp.id });
          return;
        }
        if (zoneId === 'academy') {
          setDrawerSelection({ type: 'academy' });
          return;
        }
        if (zoneId === 'community') {
          setDrawerSelection({ type: 'community' });
          return;
        }
        if (zoneId === 'atrium') {
          setDrawerSelection(null);
        }
      }
    },
    [content.experienceAnchors, content.stores],
  );

  // Apply Guided Tour stop transitions automatically
  useEffect(() => {
    if (!tourActive) return;
    const stop = GUIDED_TOUR_STOPS[tourStopIdx];
    if (!stop) {
      setTourActive(false);
      return;
    }

    const pose = getZoneTeleportPose(stop.zoneId);
    setViewMode('3d');
    setHasEntered(stop.zoneId !== 'facade');
    setActiveZone(stop.zoneId);
    setActiveFloor(pose.floor);
    setXrayEnabled(Boolean(stop.enableXray));
    if (stop.openKfcSlab) {
      setKfcSlabExplode(1);
      setDrawerSelection({ type: 'store', storeId: 'kfc' });
    } else if (stop.zoneId === 'exp-sparrow') {
      setDrawerSelection({ type: 'experience', expId: 'sparrow-shopfit' });
    } else if (stop.zoneId === 'academy') {
      setDrawerSelection({ type: 'academy' });
    } else {
      setDrawerSelection(null);
    }

    if (tourPaused) return;
    const timer = window.setTimeout(() => {
      if (tourStopIdx < GUIDED_TOUR_STOPS.length - 1) {
        setTourStopIdx((i) => i + 1);
      } else {
        setTourActive(false);
        setXrayEnabled(false);
        trackAnalyticsEvent('guided_tour_completed');
      }
    }, stop.durationSec * 1000);

    return () => window.clearTimeout(timer);
  }, [tourActive, tourPaused, tourStopIdx]);

  // Keyboard shortcut 'H' to toggle bottom dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockExpanded((v) => !v);
      } else if (e.key === 'Escape') {
        setDirectoryOpen(false);
        setDrawerSelection(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleEnterMall = () => {
    setHasEntered(true);
    teleportToZone('atrium', false);
    trackAnalyticsEvent('enter_mall');
  };

  const handleStartTour = () => {
    setViewMode('3d');
    setTourStopIdx(0);
    setTourPaused(false);
    setTourActive(true);
    trackAnalyticsEvent('guided_tour_start');
  };

  const handleStopTour = () => {
    setTourActive(false);
    setTourPaused(false);
  };

  const handleToggleXray = () => {
    setXrayEnabled((prev) => {
      const next = !prev;
      trackAnalyticsEvent('toggle_behind_the_walls', { enabled: next });
      return next;
    });
  };

  const handleSelectStore = useCallback(
    (storeId: string, openSlab?: boolean) => {
      const store = content.stores.find((s) => s.id === storeId);
      if (!store) return;
      setTourActive(false);
      teleportToZone(store.zoneId, false);
      setDrawerSelection({ type: 'store', storeId: store.id });
      if (openSlab || store.isFlagship) {
        setKfcSlabExplode(1);
      }
      trackAnalyticsEvent('inspect_store', { store: store.brandName });
    },
    [content.stores, teleportToZone],
  );

  const handleSelectExperience = useCallback(
    (zoneId: ZoneId) => {
      const exp = content.experienceAnchors.find((e) => e.zoneId === zoneId);
      if (!exp) return;
      setTourActive(false);
      teleportToZone(zoneId, false);
      setDrawerSelection({ type: 'experience', expId: exp.id });
    },
    [content.experienceAnchors, teleportToZone],
  );

  const currentTourStop = GUIDED_TOUR_STOPS[tourStopIdx];

  return (
    <ErrorBoundary>
      <div className="relative w-screen h-screen overflow-hidden flex flex-col bg-[#eae5dc] text-[#181715]">
        {/* 3-Zone Top Bar Contract (Hidden when viewing printable 2D resume) */}
        {viewMode !== 'resume' && (
          <header
            className={`fixed top-0 left-0 right-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-8 border-b transition-colors ${
              xrayEnabled && viewMode === '3d'
                ? 'bg-[#0d1420]/96 text-[#f4f6fa] border-white/12'
                : 'bg-[#f8f5ef]/96 text-[#181715] border-[#181715]/12'
            }`}
          >
            {/* Zone 1: Single-line Brand Title */}
            <button
              type="button"
              onClick={() => {
                setTourActive(false);
                setDrawerSelection(null);
                setViewMode('3d');
                teleportToZone(hasEntered ? 'atrium' : 'facade', false);
              }}
              className="font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0 text-left hover:opacity-80"
            >
              Anil Atthuluru Retail Park
            </button>

            {/* Zone 2: 4 Single-line Navigation Controls */}
            <nav
              aria-label="Primary retail park navigation"
              className="hidden md:flex items-center gap-6 text-xs font-medium"
            >
              <button
                type="button"
                onClick={() => setDirectoryOpen(true)}
                className="whitespace-nowrap shrink-0 hover:underline underline-offset-4"
              >
                Directory
              </button>
              <button
                type="button"
                onClick={tourActive ? handleStopTour : handleStartTour}
                className="whitespace-nowrap shrink-0 hover:underline underline-offset-4"
              >
                {tourActive ? 'Stop Tour' : 'Guided Tour'}
              </button>
              <button
                type="button"
                onClick={handleToggleXray}
                className={`whitespace-nowrap shrink-0 hover:underline underline-offset-4 ${
                  xrayEnabled ? 'text-[#38bdf8] font-semibold' : ''
                }`}
              >
                Behind the Walls
              </button>
              <button
                type="button"
                onClick={() => {
                  setTourActive(false);
                  setViewMode((m) => (m === 'lite' ? '3d' : 'lite'));
                  trackAnalyticsEvent('toggle_lite_mode', { to: viewMode === 'lite' ? '3d' : 'lite' });
                }}
                className="whitespace-nowrap shrink-0 hover:underline underline-offset-4"
              >
                {viewMode === 'lite' ? '3D Mode' : 'Lite Mode'}
              </button>
            </nav>

            {/* Zone 3: Single Primary Action — Always-Visible "Skip to Resume" */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTourActive(false);
                  setDrawerSelection(null);
                  setDirectoryOpen(false);
                  setViewMode('resume');
                  trackAnalyticsEvent('skip_to_resume');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  xrayEnabled && viewMode === '3d'
                    ? 'bg-[#e5c68b] text-[#11151d] hover:bg-[#f0d6a3]'
                    : 'bg-[#181715] text-white hover:bg-[#2f2d29]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Skip to Resume
              </button>
            </div>
          </header>
        )}

        {/* Primary View Stage */}
        <main className={`flex-1 relative w-full ${viewMode !== 'resume' ? 'pt-14' : ''}`}>
          {viewMode === 'resume' && (
            <PrintableResumeView
              content={content}
              onReturnTo3d={() => setViewMode('3d')}
              onOpenLite={() => setViewMode('lite')}
            />
          )}

          {viewMode === 'lite' && (
            <LiteModeFloorplan
              content={content}
              xrayEnabled={xrayEnabled}
              kfcSlabExplode={kfcSlabExplode}
              kfcActiveLayerIdx={kfcActiveLayerIdx}
              onToggleXray={handleToggleXray}
              onKfcExplodeChange={setKfcSlabExplode}
              onKfcLayerSelect={setKfcActiveLayerIdx}
              onSelectDrawer={setDrawerSelection}
              onSwitchTo3d={() => setViewMode('3d')}
              onOpenResume={() => setViewMode('resume')}
            />
          )}

          {viewMode === '3d' && (
            <div className="relative w-full h-full">
              <RetailParkViewport
                content={content}
                activeZone={activeZone}
                activeFloor={activeFloor}
                xrayEnabled={xrayEnabled}
                showLabels={showLabels && hasEntered}
                kfcSlabExplode={kfcSlabExplode}
                kfcActiveLayerIdx={kfcActiveLayerIdx}
                onSelectStore={handleSelectStore}
                onSelectExperience={handleSelectExperience}
                onSelectAcademy={() => {
                  setTourActive(false);
                  teleportToZone('academy', true);
                }}
                onSelectCommunity={() => {
                  setTourActive(false);
                  teleportToZone('community', true);
                }}
                onSelectKiosk={() => {
                  setTourActive(false);
                  setDrawerSelection({ type: 'kiosk' });
                }}
                onSelectDirectory={() => setDirectoryOpen(true)}
                onWebGlFallback={() => setViewMode('lite')}
              />

              {/* Exterior Facade Arrival CTA Bar (keeps 3D mall name arch unobstructed) */}
              {!hasEntered && !tourActive && (
                <div
                  data-testid="facade-entrance-cta"
                  className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 w-[min(680px,calc(100vw-1.5rem))] bg-[#f8f5ef]/96 border border-[#181715]/20 p-4 sm:p-5 shadow-lg"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-mono-tech text-[#b85d2a] font-semibold">
                        {content.profile.fullName} · {content.profile.relocation}
                      </p>
                      <h1 className="text-xl sm:text-2xl font-display font-bold text-[#181715]">
                        {content.mall.tagline}
                      </h1>
                      <p className="text-xs text-[#4f4b44] mt-0.5">
                        15 Projects · 7 States · 11 Cities · 8 National Retail Brands
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleEnterMall}
                        className="px-4 py-2.5 text-xs font-semibold bg-[#181715] text-white hover:bg-[#2d2b28] whitespace-nowrap"
                      >
                        Enter Mall
                      </button>
                      <button
                        type="button"
                        onClick={handleStartTour}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border border-[#181715]/25 bg-white text-[#181715] hover:bg-[#f0ece3] whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 text-[#b85d2a]" />
                        90s Tour
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Active 90-Second Guided Tour Narrator Bar */}
              {tourActive && currentTourStop && (
                <div
                  data-testid="guided-tour-bar"
                  className="fixed top-16 left-1/2 -translate-x-1/2 z-20 w-[min(680px,calc(100vw-1.5rem))] bg-[#181c24]/96 text-[#f8f5ef] border border-[#c8a464]/45 px-4 py-3 shadow-lg"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono-tech text-[#e5c68b]">
                        90-Second Recruiter Tour · Stop {tourStopIdx + 1} / {GUIDED_TOUR_STOPS.length} ·{' '}
                        {currentTourStop.title}
                      </p>
                      <p className="text-xs leading-relaxed text-white/95 mt-1">
                        {currentTourStop.narration}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTourStopIdx((i) => Math.max(0, i - 1))}
                        disabled={tourStopIdx === 0}
                        aria-label="Previous tour stop"
                        className="p-1.5 bg-white/10 hover:bg-white/20 disabled:opacity-35"
                      >
                        <SkipBack className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTourPaused((p) => !p)}
                        aria-label={tourPaused ? 'Resume guided tour' : 'Pause guided tour'}
                        className="p-1.5 bg-white/10 hover:bg-white/20"
                      >
                        {tourPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (tourStopIdx < GUIDED_TOUR_STOPS.length - 1) {
                            setTourStopIdx((i) => i + 1);
                          } else {
                            handleStopTour();
                          }
                        }}
                        aria-label="Next tour stop"
                        className="p-1.5 bg-white/10 hover:bg-white/20"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleStopTour}
                        aria-label="Stop guided tour"
                        className="p-1.5 bg-[#9e1b1b] hover:bg-[#b72222]"
                      >
                        <Square className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
              {hasEntered && (
                <div
                  className={`fixed bottom-3 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none transition-all duration-200 ${
                    drawerSelection
                      ? 'left-1/2 lg:left-[calc(50%-220px)] w-[min(1080px,calc(100vw-1rem))] lg:w-[min(940px,calc(100vw-468px))]'
                      : 'left-1/2 w-[min(1080px,calc(100vw-1rem))]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setDockExpanded((v) => !v)}
                    aria-expanded={dockExpanded}
                    aria-label={dockExpanded ? 'Hide mall controls' : 'Show mall controls'}
                    className={`pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium border border-b-0 ${
                      xrayEnabled
                        ? 'bg-[#0e1522]/96 text-[#f4f6fa] border-white/15'
                        : 'bg-[#f8f5ef]/96 text-[#181715] border-[#181715]/15'
                    }`}
                  >
                    {dockExpanded ? (
                      <>
                        <ChevronDown className="w-3 h-3" />
                        <span>Hide Controls</span>
                      </>
                    ) : (
                      <>
                        <ChevronUp className="w-3 h-3" />
                        <span>Show Controls</span>
                      </>
                    )}
                  </button>

                  {dockExpanded && (
                    <div
                      className={`pointer-events-auto w-full border p-2.5 space-y-2 shadow-lg ${
                        xrayEnabled
                          ? 'bg-[#0e1522]/96 text-[#f4f6fa] border-white/15'
                          : 'bg-[#f8f5ef]/96 text-[#181715] border-[#181715]/15'
                      }`}
                    >
                      {/* Row 1: Quick Teleport Strip (Scrollable on narrow mobile) */}
                      <div className="flex items-center gap-1.5 overflow-x-auto arch-scroll pb-0.5">
                        <button
                          type="button"
                          onClick={() => teleportToZone('atrium', false)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                            activeZone === 'atrium'
                              ? 'bg-[#181715] text-white border-[#181715]'
                              : xrayEnabled
                                ? 'bg-white/5 text-white border-white/15 hover:bg-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/15 hover:bg-[#efebe2]'
                          }`}
                        >
                          <Compass className="w-3 h-3" />
                          Atrium
                        </button>

                        {content.stores.map((store) => {
                          const isSelected = activeZone === store.zoneId;
                          return (
                            <button
                              key={store.id}
                              type="button"
                              onClick={() => handleSelectStore(store.id, store.isFlagship)}
                              className={`px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                                isSelected
                                  ? store.isFlagship
                                    ? 'bg-[#9e1b1b] text-white border-[#9e1b1b]'
                                    : 'bg-[#181715] text-white border-[#181715]'
                                  : store.isFlagship
                                    ? xrayEnabled
                                      ? 'bg-[#9e1b1b]/30 text-white border-[#ef4444]/50 hover:bg-[#9e1b1b]/50'
                                      : 'bg-[#fdf2f0] text-[#9e1b1b] border-[#9e1b1b]/35 hover:bg-[#fae4e0]'
                                    : xrayEnabled
                                      ? 'bg-white/5 text-white/90 border-white/15 hover:bg-white/15'
                                      : 'bg-white text-[#181715] border-[#181715]/15 hover:bg-[#efebe2]'
                              }`}
                            >
                              {store.isFlagship ? 'KFC · Flagship' : store.brandName}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => teleportToZone('exp-sparrow', true)}
                          className={`px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 border ${
                            activeZone === 'exp-sparrow' || activeZone === 'exp-bkdesigns'
                              ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                              : xrayEnabled
                                ? 'bg-white/5 text-white/90 border-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/15 hover:bg-[#efebe2]'
                          }`}
                        >
                          Experience Wing
                        </button>

                        <button
                          type="button"
                          onClick={() => teleportToZone('academy', true)}
                          className={`px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 border ${
                            activeZone === 'academy'
                              ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                              : xrayEnabled
                                ? 'bg-white/5 text-white/90 border-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/15 hover:bg-[#efebe2]'
                          }`}
                        >
                          Academy (1F)
                        </button>

                        <button
                          type="button"
                          onClick={() => teleportToZone('community', true)}
                          className={`px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 border ${
                            activeZone === 'community'
                              ? 'bg-[#2e7d6b] text-white border-[#2e7d6b]'
                              : xrayEnabled
                                ? 'bg-white/5 text-white/90 border-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/15 hover:bg-[#efebe2]'
                          }`}
                        >
                          Community (1F)
                        </button>
                      </div>

                      {/* Row 2: Floor Switch, X-Ray, Directory, Contact Kiosk & Labels */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleToggleXray}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 font-medium border whitespace-nowrap ${
                              xrayEnabled
                                ? 'bg-[#38bdf8] text-[#0b121c] border-[#38bdf8]'
                                : 'bg-white text-[#181715] border-[#181715]/20 hover:bg-[#efebe2]'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            Behind the Walls
                          </button>

                          <button
                            type="button"
                            onClick={() => setDirectoryOpen(true)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 font-medium border whitespace-nowrap ${
                              xrayEnabled
                                ? 'bg-white/8 text-white border-white/15 hover:bg-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/20 hover:bg-[#efebe2]'
                            }`}
                          >
                            <Building2 className="w-3 h-3" />
                            Directory
                          </button>

                          <button
                            type="button"
                            onClick={() => setDrawerSelection({ type: 'kiosk' })}
                            className={`px-2.5 py-1 font-medium border whitespace-nowrap ${
                              xrayEnabled
                                ? 'bg-white/8 text-white border-white/15 hover:bg-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/20 hover:bg-[#efebe2]'
                            }`}
                          >
                            Contact Kiosk
                          </button>

                          <button
                            type="button"
                            onClick={() => setViewMode('lite')}
                            className={`md:hidden px-2.5 py-1 font-medium border whitespace-nowrap ${
                              xrayEnabled
                                ? 'bg-white/8 text-white border-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/20'
                            }`}
                          >
                            Lite Mode
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`hidden lg:inline font-mono-tech text-[10px] ${
                              xrayEnabled ? 'text-white/75' : 'text-[#5d584f]'
                            }`}
                          >
                            {xrayEnabled
                              ? 'Blue: HVAC · Amber: Elec/VM · Red: Fire/QSR · Green: Fire Exits · Indigo: Civil'
                              : 'WASD / Arrows to walk · Drag to look · Click any store'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowLabels((v) => !v)}
                            aria-label={showLabels ? 'Hide 3D labels' : 'Show 3D labels'}
                            className={`inline-flex items-center gap-1 px-2 py-1 border whitespace-nowrap ${
                              xrayEnabled
                                ? 'bg-white/8 text-white border-white/15'
                                : 'bg-white text-[#181715] border-[#181715]/20 hover:bg-[#efebe2]'
                            }`}
                          >
                            <Tag className="w-3 h-3" />
                            {showLabels ? 'Labels' : 'Labels Off'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Unified Case Panel / Experience / Academy / Community / Kiosk Drawer */}
        <ZoneDetailDrawer
          selection={drawerSelection}
          content={content}
          dataState={dataState}
          kfcSlabExplode={kfcSlabExplode}
          kfcActiveLayerIdx={kfcActiveLayerIdx}
          onKfcExplodeChange={setKfcSlabExplode}
          onKfcLayerSelect={setKfcActiveLayerIdx}
          onOpenResume={() => {
            setDrawerSelection(null);
            setViewMode('resume');
          }}
          onClose={() => setDrawerSelection(null)}
        />

        {/* Tap-to-Teleport Directory Board Modal */}
        <DirectoryModal
          open={directoryOpen}
          activeZone={activeZone}
          onTeleport={(zoneId) => {
            setTourActive(false);
            if (viewMode === 'lite') {
              const store = content.stores.find((s) => s.zoneId === zoneId);
              if (store) setDrawerSelection({ type: 'store', storeId: store.id });
              else if (zoneId === 'academy') setDrawerSelection({ type: 'academy' });
              else if (zoneId === 'community') setDrawerSelection({ type: 'community' });
              else if (zoneId === 'exp-sparrow')
                setDrawerSelection({ type: 'experience', expId: 'sparrow-shopfit' });
              else if (zoneId === 'exp-bkdesigns')
                setDrawerSelection({ type: 'experience', expId: 'bk-designs' });
            } else {
              teleportToZone(zoneId, zoneId !== 'facade' && zoneId !== 'atrium');
            }
          }}
          onClose={() => setDirectoryOpen(false)}
        />

        {/* Semantic Real HTML Resume Mirror for SEO & Screen Readers */}
        <section className="sr-only" aria-label="Anil Atthuluru Retail Fit-Out Resume Text">
          <h2>
            {content.mall.name} — {content.profile.fullName}
          </h2>
          <p>{content.profile.title}</p>
          <p>{content.profile.summary}</p>
          <p>
            Contact: {content.profile.email} | {content.profile.linkedinUrl} | Relocation:{' '}
            {content.profile.relocation}
          </p>
          <ul>
            {content.stores.map((s) => (
              <li key={s.id}>
                {s.brandName} ({s.designCaption}): {s.scope} Outcome: {s.outcome}
              </li>
            ))}
          </ul>
          <ul>
            {content.experienceAnchors.map((e) => (
              <li key={e.id}>
                {e.company} — {e.role} ({e.period}): {e.highlights.join(' ')}
              </li>
            ))}
          </ul>
          <ul>
            {content.academy.education.map((edu) => (
              <li key={edu.id}>
                {edu.degree}, {edu.institution} ({edu.period}, {edu.score})
              </li>
            ))}
          </ul>
          <ul>
            {content.academy.certifications.map((c) => (
              <li key={c.id}>
                {c.title} ({c.issuer})
              </li>
            ))}
          </ul>
        </section>
      </div>
    </ErrorBoundary>
  );
}
