export type ViewMode = '3d' | 'lite' | 'resume';

export type FloorLevel = 'ground' | 'first';

export type ZoneId =
  | 'facade'
  | 'atrium'
  | 'store-kfc'
  | 'store-reliance'
  | 'store-pizzahut'
  | 'store-mrdiy'
  | 'store-ownd'
  | 'store-zudio'
  | 'store-vmart'
  | 'store-fabletics'
  | 'exp-sparrow'
  | 'exp-bkdesigns'
  | 'academy'
  | 'community';

export interface StoreMediaSlot {
  id: string;
  url: string;
  caption: string;
  approved_for_public_use: boolean;
}

export interface StoreThemePalette {
  primary: string;
  surface: string;
  accent: string;
  floorHex: string;
  fixtureStyle:
    | 'qsr-kfc'
    | 'department-reliance'
    | 'qsr-pizzahut'
    | 'value-mrdiy'
    | 'fashion-ownd'
    | 'fashion-zudio'
    | 'family-vmart'
    | 'athletic-fabletics';
}

export interface KfcSlabLayer {
  id: string;
  order: number;
  name: string;
  thicknessMm: string;
  colorHex: string;
  materialNote: string;
  engineeringRole: string;
}

export interface KfcRecoveryCase {
  baselineDelayRiskDays: number;
  actualDeliveryDays: number;
  daysSaved: number;
  structureAgeYears: number;
  rootCause: string;
  engineeringSolution: string;
  costRecovery: string;
  slabLayers: KfcSlabLayer[];
}

export interface StoreProjectNode {
  id: string;
  zoneId: ZoneId;
  brandName: string;
  designCaption: string;
  category: string;
  isFlagship: boolean;
  wing: 'west' | 'east';
  bayIndex: number; // 0..3 along promenade
  scope: string;
  sqft: string;
  city: string;
  budgetRange: string;
  role: string;
  outcome: string;
  tradesCoordinated: string[];
  documentsDelivered: string[];
  theme: StoreThemePalette;
  media: {
    site_photos: StoreMediaSlot[];
    drawings: StoreMediaSlot[];
  };
}

export interface ExperienceAnchor {
  id: string;
  zoneId: ZoneId;
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
  keyBrands: string[];
  cities: string[];
  accentHex: string;
}

export interface EducationRecord {
  id: string;
  degree: string;
  institution: string;
  location: string;
  period: string;
  score: string;
}

export interface AcademicOrInternshipProject {
  id: string;
  title: string;
  organization: string;
  period: string;
  tools: string[];
  summary: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  type: 'Certificate' | 'Membership';
}

export interface CommunityRole {
  id: string;
  role: string;
  organization: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface HeadlineMetric {
  value: string;
  label: string;
  sublabel: string;
}

export interface RetailParkContent {
  mall: {
    name: string;
    tagline: string;
    deployUrl: string;
  };
  profile: {
    fullName: string;
    title: string;
    relocation: string;
    email: string;
    linkedinUrl: string;
    linkedinDisplay: string;
    summary: string;
    headlineMetrics: HeadlineMetric[];
    states: string[];
    cities: string[];
    trades: string[];
    documents: string[];
    technicalSkills: string[];
    software: string[];
  };
  stores: StoreProjectNode[];
  kfcFlagship: KfcRecoveryCase;
  experienceAnchors: ExperienceAnchor[];
  academy: {
    education: EducationRecord[];
    projectsAndInternships: AcademicOrInternshipProject[];
    certifications: CertificationItem[];
    software: string[];
  };
  community: CommunityRole[];
}

export interface TeleportPose {
  zoneId: ZoneId;
  label: string;
  shortLabel: string;
  floor: FloorLevel;
  group: 'Overview' | 'Ground Floor Stores' | 'Experience Wing' | 'First Floor';
  position: [number, number, number];
  lookAt: [number, number, number];
}

export interface GuidedTourStop {
  id: string;
  zoneId: ZoneId;
  title: string;
  durationSec: number;
  narration: string;
  enableXray?: boolean;
  openKfcSlab?: boolean;
}
