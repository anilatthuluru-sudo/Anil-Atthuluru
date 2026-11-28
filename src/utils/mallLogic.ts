import type {
  FloorLevel,
  GuidedTourStop,
  StoreMediaSlot,
  StoreProjectNode,
  TeleportPose,
  ViewMode,
  ZoneId,
} from '../types/retailPark';

export const MALL_WALK_BOUNDS = {
  ground: {
    minX: -11.4,
    maxX: 11.4,
    minZ: -38.5,
    maxZ: 34.0,
    eyeY: 1.72,
  },
  first: {
    minX: -10.8,
    maxX: 10.8,
    minZ: -20.0,
    maxZ: 8.5,
    eyeY: 6.32, // mezzanine floor 4.6 + 1.72 eye height
  },
} as const;

export const STORE_BAY_Z: readonly number[] = [-1.5, -10.0, -18.5, -27.0];

export function getStoreWorldOrigin(store: Pick<StoreProjectNode, 'wing' | 'bayIndex'>): {
  frontX: number;
  centerX: number;
  centerZ: number;
  facingDir: 1 | -1;
} {
  const z = STORE_BAY_Z[store.bayIndex] ?? -1.5;
  if (store.wing === 'west') {
    return { frontX: -6.0, centerX: -9.5, centerZ: z, facingDir: 1 };
  }
  return { frontX: 6.0, centerX: 9.5, centerZ: z, facingDir: -1 };
}

export const TELEPORT_POSES: Record<ZoneId, TeleportPose> = {
  facade: {
    zoneId: 'facade',
    label: 'Exterior Facade & Entrance',
    shortLabel: 'Facade',
    floor: 'ground',
    group: 'Overview',
    position: [0, 3.6, 33.5],
    lookAt: [0, 4.4, 18.0],
  },
  atrium: {
    zoneId: 'atrium',
    label: 'Grand Atrium & Contact Kiosk',
    shortLabel: 'Atrium',
    floor: 'ground',
    group: 'Overview',
    position: [0, 2.4, 18.6],
    lookAt: [0, 2.5, 4.0],
  },
  'store-kfc': {
    zoneId: 'store-kfc',
    label: 'KFC — Flagship Slab Recovery',
    shortLabel: 'KFC ★',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [1.1, 2.15, -0.4],
    lookAt: [-9.2, 2.05, -1.7],
  },
  'store-reliance': {
    zoneId: 'store-reliance',
    label: 'Reliance',
    shortLabel: 'Reliance',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [1.1, 2.15, -9.2],
    lookAt: [-9.2, 2.0, -10.0],
  },
  'store-pizzahut': {
    zoneId: 'store-pizzahut',
    label: 'Pizza Hut',
    shortLabel: 'Pizza Hut',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [1.1, 2.15, -17.7],
    lookAt: [-9.2, 2.0, -18.5],
  },
  'store-mrdiy': {
    zoneId: 'store-mrdiy',
    label: 'Mr.DIY',
    shortLabel: 'Mr.DIY',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [1.1, 2.15, -26.2],
    lookAt: [-9.2, 2.0, -27.0],
  },
  'store-ownd': {
    zoneId: 'store-ownd',
    label: 'OWND (ABFRL)',
    shortLabel: 'OWND',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [-1.1, 2.15, -0.7],
    lookAt: [9.2, 2.0, -1.5],
  },
  'store-zudio': {
    zoneId: 'store-zudio',
    label: 'Zudio',
    shortLabel: 'Zudio',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [-1.1, 2.15, -9.2],
    lookAt: [9.2, 2.0, -10.0],
  },
  'store-vmart': {
    zoneId: 'store-vmart',
    label: 'V-Mart',
    shortLabel: 'V-Mart',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [-1.1, 2.15, -17.7],
    lookAt: [9.2, 2.0, -18.5],
  },
  'store-fabletics': {
    zoneId: 'store-fabletics',
    label: 'Fabletics (RBL)',
    shortLabel: 'Fabletics',
    floor: 'ground',
    group: 'Ground Floor Stores',
    position: [-1.1, 2.15, -26.2],
    lookAt: [9.2, 2.0, -27.0],
  },
  'exp-sparrow': {
    zoneId: 'exp-sparrow',
    label: 'Sparrow Shopfit (2026–Present)',
    shortLabel: 'Sparrow Shopfit',
    floor: 'ground',
    group: 'Experience Wing',
    position: [-3.2, 2.0, -31.8],
    lookAt: [-5.4, 2.1, -38.8],
  },
  'exp-bkdesigns': {
    zoneId: 'exp-bkdesigns',
    label: 'B.K. Designs (2025)',
    shortLabel: 'B.K. Designs',
    floor: 'ground',
    group: 'Experience Wing',
    position: [3.2, 2.0, -31.8],
    lookAt: [5.4, 2.1, -38.8],
  },
  academy: {
    zoneId: 'academy',
    label: 'First Floor — Academy & Certs',
    shortLabel: 'Academy (1F)',
    floor: 'first',
    group: 'First Floor',
    position: [-2.6, 6.45, -5.8],
    lookAt: [-9.2, 6.2, -6.5],
  },
  community: {
    zoneId: 'community',
    label: 'First Floor — Community Zone',
    shortLabel: 'Community (1F)',
    floor: 'first',
    group: 'First Floor',
    position: [2.6, 6.45, -5.8],
    lookAt: [9.2, 6.2, -6.5],
  },
};

export const TELEPORT_LIST: TeleportPose[] = Object.values(TELEPORT_POSES);

export function getZoneTeleportPose(zoneId: ZoneId): TeleportPose {
  return TELEPORT_POSES[zoneId] ?? TELEPORT_POSES.atrium;
}

/**
 * Total duration: 10 + 14 + 20 + 12 + 12 + 11 + 11 = 90 seconds
 */
export const GUIDED_TOUR_STOPS: GuidedTourStop[] = [
  {
    id: 'tour-facade',
    zoneId: 'facade',
    title: '01. Entrance Facade',
    durationSec: 10,
    narration:
      'Welcome to Anil Atthuluru Retail Park — a walkable 3D resume showcasing on-time Pan-India retail fit-out delivery.',
  },
  {
    id: 'tour-atrium',
    zoneId: 'atrium',
    title: '02. Grand Atrium Proof',
    durationSec: 14,
    narration:
      '15 store projects across 7 states and 11 cities, 6,000–9,000 sqft formats, ₹30L–₹1Cr budgets, and 25–50 workers managed across 2–3 concurrent sites.',
  },
  {
    id: 'tour-kfc',
    zoneId: 'store-kfc',
    title: '03. Flagship KFC Recovery',
    durationSec: 20,
    narration:
      'Facing a 35-day opening risk from QSR slab leakage on a 30-year-old mall, Anil designed and delivered multi-layer bitumen waterproofing in 20 days — saving 15 days within budget.',
    openKfcSlab: true,
  },
  {
    id: 'tour-fashion',
    zoneId: 'store-fabletics',
    title: '04. Fashion & Lifestyle Concourse',
    durationSec: 12,
    narration:
      'Eight stylised brand fit-out spaces spanning Reliance, Pizza Hut, KFC, Mr.DIY, OWND (ABFRL), Zudio, V-Mart, and Fabletics (RBL).',
  },
  {
    id: 'tour-xray',
    zoneId: 'atrium',
    title: '05. Behind the Walls (MEP X-Ray)',
    durationSec: 12,
    narration:
      'X-Ray mode reveals the coordinated trade packages Anil manages on-site: Civil, MEP (HVAC, electrical, plumbing/fire), Joinery, Flooring/False Ceiling, and VM/Signage.',
    enableXray: true,
  },
  {
    id: 'tour-experience',
    zoneId: 'exp-sparrow',
    title: '06. Experience Wing Anchors',
    durationSec: 11,
    narration:
      'Hands-on Project Engineer execution at Sparrow Shopfit (Jan 2026–Present) and B.K. Designs (Jan–Dec 2025) with full DPR, PO tracker, snag list, and handover packs.',
  },
  {
    id: 'tour-academy',
    zoneId: 'academy',
    title: '07. First-Floor Academy & Community',
    durationSec: 11,
    narration:
      'B.Tech & Diploma in Civil Engineering, Revit/Robot/STAAD.Pro structural analysis, edX & NPTEL certifications, M.ASCE membership, E-Cell IIT Bombay, and Aabhaya leadership.',
  },
];

export function getApprovedStoreMedia(
  store: Pick<StoreProjectNode, 'media'>,
): { photos: StoreMediaSlot[]; drawings: StoreMediaSlot[] } {
  const isApproved = (slot: StoreMediaSlot) =>
    slot.approved_for_public_use === true && slot.url.trim().length > 0;
  return {
    photos: store.media.site_photos.filter(isApproved),
    drawings: store.media.drawings.filter(isApproved),
  };
}

export function clampWalkPosition(
  x: number,
  z: number,
  floor: FloorLevel,
): { x: number; y: number; z: number } {
  const bounds = MALL_WALK_BOUNDS[floor];
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    y: bounds.eyeY,
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, z)),
  };
}

export interface DeviceCapabilitySignals {
  hasWebGl: boolean;
  prefersReducedMotion: boolean;
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
  isMobileViewport: boolean;
  isSoftwareRenderer?: boolean;
}

/**
 * Recommends 'lite' automatically only on weak mobile hardware, missing WebGL,
 * or explicit reduced-motion preference. Desktop software WebGL (e.g. headless test
 * browsers or desktop VDI) stays in optimized '3d' mode so the full 3D scene remains accessible.
 */
export function detectRecommendedMode(signals: DeviceCapabilitySignals): ViewMode {
  if (!signals.hasWebGl) return 'lite';
  if (signals.prefersReducedMotion) return 'lite';
  const lowCores =
    typeof signals.hardwareConcurrency === 'number' &&
    signals.hardwareConcurrency > 0 &&
    signals.hardwareConcurrency <= 2;
  const lowRam =
    typeof signals.deviceMemoryGb === 'number' &&
    signals.deviceMemoryGb > 0 &&
    signals.deviceMemoryGb <= 2;
  if (signals.isMobileViewport && (lowCores || lowRam)) {
    return 'lite';
  }
  return '3d';
}

export interface AnalyticsEventRecord {
  event: string;
  timestamp: string;
  payload?: Record<string, string | number | boolean>;
}

const analyticsBuffer: AnalyticsEventRecord[] = [];

export function trackAnalyticsEvent(
  event: string,
  payload?: Record<string, string | number | boolean>,
): AnalyticsEventRecord {
  const record: AnalyticsEventRecord = {
    event,
    timestamp: new Date().toISOString(),
    payload,
  };
  analyticsBuffer.push(record);
  if (analyticsBuffer.length > 100) analyticsBuffer.shift();

  if (typeof window !== 'undefined') {
    const win = window as unknown as {
      gtag?: (cmd: string, name: string, params?: Record<string, unknown>) => void;
      plausible?: (name: string, opts?: { props?: Record<string, unknown> }) => void;
      __RETAIL_PARK_ANALYTICS__?: AnalyticsEventRecord[];
    };
    win.__RETAIL_PARK_ANALYTICS__ = analyticsBuffer;
    if (typeof win.gtag === 'function') {
      win.gtag('event', event, payload);
    }
    if (typeof win.plausible === 'function') {
      win.plausible(event, { props: payload });
    }
  }
  return record;
}
