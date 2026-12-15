export type WasteCategory =
  | 'Recyclables (Plastic / Metal / Glass)'
  | 'Organic / Food Waste'
  | 'Paper & Cardboard'
  | 'General / Residual Waste'
  | 'Hazardous & E-Waste';

export const WASTE_CATEGORIES: WasteCategory[] = [
  'Recyclables (Plastic / Metal / Glass)',
  'Organic / Food Waste',
  'Paper & Cardboard',
  'General / Residual Waste',
  'Hazardous & E-Waste',
];

export interface SortingLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  selectedCategory: WasteCategory;
  detectedCategory: string;
  detectedItems: string[];
  weightKg: number;
  isCorrect: boolean;
  confidence: number;
  pointsEarned: number;
  feedback: string;
  correctiveGuidance: string;
}

export interface CollectionScheduleItem {
  id: string;
  date: string;
  timeWindow: string;
  stream: WasteCategory;
  truckUnit: string;
  urgent?: boolean;
  status: 'Scheduled' | 'Completed' | 'En Route';
  estimatedKg: number;
}

export interface RedeemedVoucher {
  id: string;
  rewardId: string;
  title: string;
  partner: string;
  category: 'Utility Bill' | 'Supermarket' | 'Eco Products' | 'Local Business';
  pointsSpent: number;
  voucherCode: string;
  redeemedAt: string;
}

export interface RewardCatalogItem {
  id: string;
  title: string;
  partner: string;
  category: 'Utility Bill' | 'Supermarket' | 'Eco Products' | 'Local Business';
  pointsCost: number;
  discountValue: string;
  description: string;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  period: string;
  scope: 'Neighborhood' | 'Household' | 'Citywide';
  targetDescription: string;
  bonusPoints: number;
  participantsCount: number;
  progressPercent: number;
  joined: boolean;
}

export interface NeighborhoodPeer {
  id: string;
  name: string;
  district: string;
  accuracyRate: number;
  recycledKg14d: number;
  greenPoints: number;
  monthlyFeeUsd: number;
  isCurrentHousehold?: boolean;
}

export interface HouseholdProfile {
  code: string;
  householdName: string;
  residentName: string;
  address: string;
  district: string;
  coordinates?: { lat: number; lng: number } | null;
  greenPoints: number;
  lastCheckIn?: string;
  streakMonth?: string;
  feeCreditVnd?: number;
  invoiceMonth?: string;
  invoiceStatus?: string;
  paidAt?: string;
  habitStreakDays: number;
  habitTargetDays: number;
  monthlyBaseBillUsd: number;
  monthlyEcoDiscountUsd: number;
  neighborhoodAvgBillUsd: number;
  neighborhoodAvgAccuracy: number;
  logs14Days: SortingLogEntry[];
  schedule: CollectionScheduleItem[];
  redeemedVouchers: RedeemedVoucher[];
  joinedChallengeIds: string[];
}

export interface DashboardPayload {
  household: HouseholdProfile;
  rewardsCatalog: RewardCatalogItem[];
  challenges: CommunityChallenge[];
  leaderboard: NeighborhoodPeer[];
}

export interface VerifyWasteResponse {
  verification: {
    isCorrect: boolean;
    detectedItems: string[];
    actualCategory: string;
    binColor: 'blue' | 'green' | 'orange';
    binColorLabel: string;
    binCompartment: string;
    confidence: number;
    estimatedWeightKg: number;
    pointsEarned: number;
    feedback: string;
    correctiveGuidance: string;
  };
  logEntry: SortingLogEntry;
  household: HouseholdProfile;
}
