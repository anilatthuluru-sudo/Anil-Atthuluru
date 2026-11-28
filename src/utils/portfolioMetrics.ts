import type {
  BayGeometryLayout,
  BaySlot,
  CameraPose,
  Certification,
  PortfolioProfile,
  StoreProject,
  TourWaypoint,
} from '../types/portfolio';

export interface PortfolioAggregateMetrics {
  totalStores: number;
  totalSqm: number;
  totalCapexMillions: number;
  avgDurationWeeks: number;
  avgCeilingHeightM: number;
  netDaysAheadOfSchedule: number;
  activeCertifications: number;
}

export const BAY_SLOTS: BaySlot[] = [
  'bay-1',
  'bay-2',
  'bay-3',
  'bay-4',
  'bay-5',
  'bay-6',
];

const BAY_LAYOUT_MAP: Record<BaySlot, BayGeometryLayout> = {
  'bay-1': {
    baySlot: 'bay-1',
    wing: 'west',
    centerX: -12.5,
    centerZ: 10,
    facingSign: 1,
    width: 9.2,
    depth: 9.0,
    height: 5.8,
  },
  'bay-2': {
    baySlot: 'bay-2',
    wing: 'west',
    centerX: -12.5,
    centerZ: -2,
    facingSign: 1,
    width: 9.2,
    depth: 9.0,
    height: 5.8,
  },
  'bay-3': {
    baySlot: 'bay-3',
    wing: 'west',
    centerX: -12.5,
    centerZ: -14,
    facingSign: 1,
    width: 9.2,
    depth: 9.0,
    height: 5.8,
  },
  'bay-4': {
    baySlot: 'bay-4',
    wing: 'east',
    centerX: 12.5,
    centerZ: 10,
    facingSign: -1,
    width: 9.2,
    depth: 9.0,
    height: 5.8,
  },
  'bay-5': {
    baySlot: 'bay-5',
    wing: 'east',
    centerX: 12.5,
    centerZ: -2,
    facingSign: -1,
    width: 9.2,
    depth: 9.0,
    height: 5.8,
  },
  'bay-6': {
    baySlot: 'bay-6',
    wing: 'east',
    centerX: 12.5,
    centerZ: -14,
    facingSign: -1,
    width: 9.2,
    depth: 9.0,
    height: 5.8,
  },
};

export function getBayLayout(baySlot: BaySlot): BayGeometryLayout {
  return BAY_LAYOUT_MAP[baySlot];
}

export function getOverviewCameraPose(): CameraPose {
  return {
    position: [0, 6.4, 24.5],
    target: [0, 3.1, -6.5],
  };
}

export function getAvatarFocusPose(): CameraPose {
  return {
    position: [3.2, 2.35, 8.6],
    target: [0, 1.45, 2.5],
  };
}

export function getStoreTourWaypoints(baySlot: BaySlot): TourWaypoint[] {
  const layout = getBayLayout(baySlot);
  const s = layout.facingSign; // +1 for west wing (opens toward +X), -1 for east wing (opens toward -X)
  const frontEdgeX = layout.centerX + s * (layout.depth / 2);

  return [
    {
      id: 'facade',
      label: 'Facade Elevation',
      description: 'Storefront portal geometry, signage integration, and concourse threshold.',
      pose: {
        position: [frontEdgeX + s * 6.8, 3.0, layout.centerZ + 2.2],
        target: [layout.centerX + s * 1.2, 2.6, layout.centerZ],
      },
    },
    {
      id: 'sales-floor',
      label: 'Sales Floor Tour',
      description: 'Interior walkthrough view across bespoke display plinths and customer circulation.',
      pose: {
        position: [frontEdgeX - s * 1.4, 1.85, layout.centerZ + 1.5],
        target: [layout.centerX - s * 2.4, 1.6, layout.centerZ - 0.8],
      },
    },
    {
      id: 'cashwrap',
      label: 'Millwork & Feature Counter',
      description: 'Close-up architectural study of monolithic joinery, display niches, and finishes.',
      pose: {
        position: [layout.centerX + s * 0.4, 1.75, layout.centerZ - 2.3],
        target: [layout.centerX - s * 2.2, 1.35, layout.centerZ + 0.6],
      },
    },
    {
      id: 'mep-ceiling',
      label: 'MEP & Ceiling Grid',
      description: 'Upward inspection of HVAC distribution, acoustic baffles, and recessed lighting coves.',
      pose: {
        position: [frontEdgeX - s * 0.8, 1.55, layout.centerZ - 1.8],
        target: [layout.centerX - s * 1.8, 4.7, layout.centerZ + 0.4],
      },
    },
  ];
}

export function computePortfolioMetrics(
  projects: StoreProject[],
  certifications: Certification[],
): PortfolioAggregateMetrics {
  const totalStores = projects.length;
  if (totalStores === 0) {
    return {
      totalStores: 0,
      totalSqm: 0,
      totalCapexMillions: 0,
      avgDurationWeeks: 0,
      avgCeilingHeightM: 0,
      netDaysAheadOfSchedule: 0,
      activeCertifications: certifications.filter((c) => c.status !== 'In Progress').length,
    };
  }

  let totalSqm = 0;
  let totalCapexMillions = 0;
  let totalWeeks = 0;
  let totalHeight = 0;
  let totalVarianceDays = 0;

  for (const p of projects) {
    totalSqm += p.areaSqm;
    totalCapexMillions += p.capexUsdMillions;
    totalWeeks += p.durationWeeks;
    totalHeight += p.ceilingHeightM;
    totalVarianceDays += p.scheduleVarianceDays;
  }

  return {
    totalStores,
    totalSqm: Math.round(totalSqm),
    totalCapexMillions: Number(totalCapexMillions.toFixed(2)),
    avgDurationWeeks: Number((totalWeeks / totalStores).toFixed(1)),
    avgCeilingHeightM: Number((totalHeight / totalStores).toFixed(1)),
    netDaysAheadOfSchedule: -totalVarianceDays, // negative variance days = ahead of schedule
    activeCertifications: certifications.filter((c) => c.status !== 'In Progress').length,
  };
}

export function formatScheduleVariance(days: number): string {
  if (days < 0) return `${Math.abs(days)}d ahead`;
  if (days === 0) return 'On schedule';
  return `+${days}d variance`;
}

export function sanitizeSlugId(input: string, fallbackPrefix = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Date.now().toString(36).slice(-4);
  return cleaned.length >= 2 ? `${cleaned}-${suffix}` : `${fallbackPrefix}-${suffix}`;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function validateProfileInput(
  profile: Pick<
    PortfolioProfile,
    'mallName' | 'managerName' | 'title' | 'locationRegion' | 'bio' | 'yearsExperience' | 'onTimeDeliveryRate' | 'budgetAccuracyRate'
  >,
): ValidationResult {
  const errors: Record<string, string> = {};
  if (profile.mallName.trim().length < 2 || profile.mallName.trim().length > 80) {
    errors.mallName = 'Mall / Resume Name must be between 2 and 80 characters.';
  }
  if (profile.managerName.trim().length < 2 || profile.managerName.trim().length > 80) {
    errors.managerName = 'Manager Name must be between 2 and 80 characters.';
  }
  if (profile.title.trim().length < 2 || profile.title.trim().length > 100) {
    errors.title = 'Professional Title must be between 2 and 100 characters.';
  }
  if (profile.locationRegion.trim().length < 2 || profile.locationRegion.trim().length > 80) {
    errors.locationRegion = 'Region must be between 2 and 80 characters.';
  }
  if (profile.bio.trim().length < 10 || profile.bio.trim().length > 600) {
    errors.bio = 'Executive summary must be between 10 and 600 characters.';
  }
  if (Number.isNaN(profile.yearsExperience) || profile.yearsExperience < 0 || profile.yearsExperience > 60) {
    errors.yearsExperience = 'Years of experience must be between 0 and 60.';
  }
  if (Number.isNaN(profile.onTimeDeliveryRate) || profile.onTimeDeliveryRate < 0 || profile.onTimeDeliveryRate > 100) {
    errors.onTimeDeliveryRate = 'On-time rate must be between 0 and 100%.';
  }
  if (Number.isNaN(profile.budgetAccuracyRate) || profile.budgetAccuracyRate < 0 || profile.budgetAccuracyRate > 100) {
    errors.budgetAccuracyRate = 'Budget accuracy must be between 0 and 100%.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateStoreProjectInput(
  input: Pick<
    StoreProject,
    | 'storeName'
    | 'brandCategory'
    | 'mallLocation'
    | 'areaSqm'
    | 'durationWeeks'
    | 'capexUsdMillions'
    | 'ceilingHeightM'
    | 'lightingDensityWm2'
    | 'scheduleVarianceDays'
    | 'sustainabilityRating'
    | 'completionYear'
    | 'accentHex'
    | 'scopeSummary'
    | 'mepSpecs'
    | 'millworkSpecs'
  >,
): ValidationResult {
  const errors: Record<string, string> = {};

  if (input.storeName.trim().length < 2 || input.storeName.trim().length > 80) {
    errors.storeName = 'Store name must be 2–80 characters.';
  }
  if (input.brandCategory.trim().length < 2 || input.brandCategory.trim().length > 60) {
    errors.brandCategory = 'Category must be 2–60 characters.';
  }
  if (input.mallLocation.trim().length < 2 || input.mallLocation.trim().length > 100) {
    errors.mallLocation = 'Location wing must be 2–100 characters.';
  }
  if (Number.isNaN(input.areaSqm) || input.areaSqm < 10 || input.areaSqm > 50000) {
    errors.areaSqm = 'Floor area must be 10–50,000 m².';
  }
  if (Number.isNaN(input.durationWeeks) || input.durationWeeks < 1 || input.durationWeeks > 260) {
    errors.durationWeeks = 'Duration must be 1–260 weeks.';
  }
  if (Number.isNaN(input.capexUsdMillions) || input.capexUsdMillions < 0.05 || input.capexUsdMillions > 200) {
    errors.capexUsdMillions = 'CapEx must be $0.05M–$200M.';
  }
  if (Number.isNaN(input.ceilingHeightM) || input.ceilingHeightM < 2.2 || input.ceilingHeightM > 20) {
    errors.ceilingHeightM = 'Clear height must be 2.2–20.0 m.';
  }
  if (Number.isNaN(input.lightingDensityWm2) || input.lightingDensityWm2 < 1 || input.lightingDensityWm2 > 100) {
    errors.lightingDensityWm2 = 'Lighting density must be 1–100 W/m².';
  }
  if (Number.isNaN(input.scheduleVarianceDays) || input.scheduleVarianceDays < -180 || input.scheduleVarianceDays > 180) {
    errors.scheduleVarianceDays = 'Variance must be -180 to +180 days.';
  }
  if (input.sustainabilityRating.trim().length < 2 || input.sustainabilityRating.trim().length > 40) {
    errors.sustainabilityRating = 'Sustainability rating must be 2–40 characters.';
  }
  if (Number.isNaN(input.completionYear) || input.completionYear < 1995 || input.completionYear > 2035) {
    errors.completionYear = 'Year must be between 1995 and 2035.';
  }
  if (!HEX_COLOR_RE.test(input.accentHex.trim())) {
    errors.accentHex = 'Accent color must be a valid 6-digit hex code (e.g. #b38d54).';
  }
  if (input.scopeSummary.trim().length < 10 || input.scopeSummary.trim().length > 500) {
    errors.scopeSummary = 'Scope summary must be 10–500 characters.';
  }
  if (input.mepSpecs.trim().length < 4 || input.mepSpecs.trim().length > 320) {
    errors.mepSpecs = 'MEP specs must be 4–320 characters.';
  }
  if (input.millworkSpecs.trim().length < 4 || input.millworkSpecs.trim().length > 320) {
    errors.millworkSpecs = 'Millwork specs must be 4–320 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCertificationInput(
  input: Pick<Certification, 'code' | 'title' | 'issuer' | 'credentialId' | 'issueYear'>,
): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.code.trim().length < 2 || input.code.trim().length > 24) {
    errors.code = 'Code must be 2–24 characters.';
  }
  if (input.title.trim().length < 3 || input.title.trim().length > 120) {
    errors.title = 'Certification title must be 3–120 characters.';
  }
  if (input.issuer.trim().length < 2 || input.issuer.trim().length > 100) {
    errors.issuer = 'Issuer must be 2–100 characters.';
  }
  if (input.credentialId.trim().length < 2 || input.credentialId.trim().length > 60) {
    errors.credentialId = 'Credential ID must be 2–60 characters.';
  }
  if (Number.isNaN(input.issueYear) || input.issueYear < 1990 || input.issueYear > 2035) {
    errors.issueYear = 'Issue year must be 1990–2035.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateInquiryInput(input: {
  senderName: string;
  organization: string;
  projectType: string;
  message: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.senderName.trim().length < 2 || input.senderName.trim().length > 80) {
    errors.senderName = 'Please enter your name (2–80 characters).';
  }
  if (input.organization.trim().length < 2 || input.organization.trim().length > 100) {
    errors.organization = 'Please enter your firm or brand (2–100 characters).';
  }
  if (input.projectType.trim().length < 2 || input.projectType.trim().length > 60) {
    errors.projectType = 'Please specify a project type.';
  }
  if (input.message.trim().length < 10 || input.message.trim().length > 800) {
    errors.message = 'Project brief must be between 10 and 800 characters.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
