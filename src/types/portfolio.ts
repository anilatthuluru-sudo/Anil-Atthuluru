export type BaySlot = 'bay-1' | 'bay-2' | 'bay-3' | 'bay-4' | 'bay-5' | 'bay-6';

export type FacadeStyle =
  | 'travertine-fluted'
  | 'limestone-arch'
  | 'basalt-oak'
  | 'steel-onyx'
  | 'walnut-acoustic'
  | 'marble-bronze';

export type SkillCategory =
  | 'Fit-Out Delivery'
  | 'MEP & Technical'
  | 'Commercial & CapEx'
  | 'BIM & Codes';

export type RenderMode = 'photoreal' | 'blueprint' | 'mep-xray' | 'evening';

export type TourWaypointId = 'facade' | 'sales-floor' | 'cashwrap' | 'mep-ceiling';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  proficiency: number; // 0-100
  projectsApplied: number;
}

export interface PortfolioProfile {
  id: string;
  mallName: string;
  managerName: string;
  title: string;
  locationRegion: string;
  bio: string;
  yearsExperience: number;
  onTimeDeliveryRate: number;
  budgetAccuracyRate: number;
  availabilityStatus: string;
  linkedinHandle: string;
  portfolioUrl: string;
  skills: SkillItem[];
  isPublished: boolean;
  ownerId: string;
}

export interface StoreProject {
  id: string;
  portfolioId: string;
  baySlot: BaySlot;
  storeName: string;
  brandCategory: string;
  mallLocation: string;
  areaSqm: number;
  durationWeeks: number;
  capexUsdMillions: number;
  ceilingHeightM: number;
  lightingDensityWm2: number;
  scheduleVarianceDays: number;
  sustainabilityRating: string;
  completionYear: number;
  accentHex: string;
  facadeStyle: FacadeStyle;
  scopeSummary: string;
  mepSpecs: string;
  millworkSpecs: string;
  renderImageUrl: string;
  isPublished: boolean;
  ownerId: string;
}

export interface Certification {
  id: string;
  portfolioId: string;
  code: string;
  title: string;
  issuer: string;
  credentialId: string;
  issueYear: number;
  status: 'Active' | 'Renewed' | 'In Progress';
  isPublished: boolean;
  ownerId: string;
}

export interface CareerMilestone {
  id: string;
  portfolioId: string;
  role: string;
  organization: string;
  period: string;
  location: string;
  portfolioManagedUsd: string;
  highlight: string;
  sortOrder: number;
  isPublished: boolean;
  ownerId: string;
}

export interface PortfolioInquiry {
  id: string;
  portfolioId: string;
  senderUid: string;
  senderName: string;
  organization: string;
  projectType: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
}

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface TourWaypoint {
  id: TourWaypointId;
  label: string;
  description: string;
  pose: CameraPose;
}

export interface BayGeometryLayout {
  baySlot: BaySlot;
  wing: 'west' | 'east';
  centerX: number;
  centerZ: number;
  facingSign: 1 | -1; // +1 faces +X (west wing facing concourse), -1 faces -X (east wing facing concourse)
  width: number;
  depth: number;
  height: number;
}
