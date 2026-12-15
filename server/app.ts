import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type {
  CollectionScheduleItem,
  CommunityChallenge,
  HouseholdProfile,
  NeighborhoodPeer,
  RewardCatalogItem,
  SortingLogEntry,
  WasteCategory,
} from '../src/types.js';

const REWARDS_CATALOG: RewardCatalogItem[] = [
  {
    id: 'rew-trash-fee',
    title: 'Cấn trừ tiền rác tháng này · Trash fee credit',
    partner: 'GreenTruck',
    category: 'Utility Bill',
    pointsCost: 50,
    discountValue: '-5.000đ',
    description: 'Trừ trực tiếp vào tiền rác tháng này. Deducted from this month’s fee.',
  },
  {
    id: 'rew-utility-elec',
    title: '15% Electricity Bill Eco-Credit',
    partner: 'EVN Green Grid Partner',
    category: 'Utility Bill',
    pointsCost: 100,
    discountValue: '10.000đ tiền điện',
    description: 'Direct credit applied to your upcoming residential electricity statement.',
  },
  {
    id: 'rew-utility-water',
    title: '20% Clean Water Utility Rebate',
    partner: 'Sawaco Eco-Municipal',
    category: 'Utility Bill',
    pointsCost: 100,
    discountValue: '10.000đ tiền nước',
    description: 'Automatic municipal water bill reduction for verified 14-day recyclers.',
  },
  {
    id: 'rew-market-coop',
    title: 'Zero-Waste Supermarket Voucher',
    partner: 'GreenMart & Co-op',
    category: 'Supermarket',
    pointsCost: 200,
    discountValue: 'Voucher 20.000đ',
    description: 'Redeemable at checkout for fresh produce and refillable pantry staples.',
  },
  {
    id: 'rew-market-convenience',
    title: 'Fresh Corner Store Eco Pass',
    partner: 'CircleGreen Express',
    category: 'Supermarket',
    pointsCost: 150,
    discountValue: 'Voucher 15.000đ',
    description: 'Valid on reusable tumblers, organic snacks, and daily essentials.',
  },
  {
    id: 'rew-eco-compost',
    title: '40% Off Countertop Compost Bin',
    partner: 'BambooCraft Living',
    category: 'Eco Products',
    pointsCost: 150,
    discountValue: 'Voucher 15.000đ',
    description: 'Activated carbon-filter kitchen caddy built from recycled bamboo fiber.',
  },
  {
    id: 'rew-local-cafe',
    title: 'Bring-Your-Cup Roastery Pass',
    partner: 'Canopy Roasters District 2',
    category: 'Local Business',
    pointsCost: 150,
    discountValue: 'Voucher 15.000đ',
    description: 'Supporting neighborhood zero-cup waste cafés in our partner network.',
  },
];

const BASE_CHALLENGES: Omit<CommunityChallenge, 'joined'>[] = [
  {
    id: 'chal-21-habit',
    title: '21-Day Zero-Contamination Sprint',
    period: 'Monthly Campaign · Dec 2026',
    scope: 'Household',
    targetDescription: 'Achieve 21 consecutive days of verified sorting without bin contamination.',
    bonusPoints: 500,
    participantsCount: 342,
    progressPercent: 67,
  },
  {
    id: 'chal-district-battle',
    title: 'Thao Dien vs. Phu My Hung Recovery Cup',
    period: 'Bi-Weekly Neighborhood Challenge',
    scope: 'Neighborhood',
    targetDescription: 'Divert 2,500 kg of clean PET plastics and aluminum cans per district.',
    bonusPoints: 350,
    participantsCount: 1280,
    progressPercent: 78,
  },
  {
    id: 'chal-ewaste-drive',
    title: 'Safe Battery & E-Waste Collection Drive',
    period: 'Weekend Special · Dec 18–20',
    scope: 'Citywide',
    targetDescription: 'Schedule at least 1 Hazardous & E-Waste smart-truck pickup this month.',
    bonusPoints: 250,
    participantsCount: 615,
    progressPercent: 54,
  },
];

function dateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function dateDaysAhead(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function buildInitialLogs(seedOffset: number): SortingLogEntry[] {
  const entries: Array<{
    daysAgo: number;
    selected: WasteCategory;
    detected: string;
    items: string[];
    kg: number;
    correct: boolean;
    conf: number;
    pts: number;
    feedback: string;
    guidance: string;
  }> = [
    {
      daysAgo: 13,
      selected: 'Recyclables (Plastic / Metal / Glass)',
      detected: 'Recyclables (Plastic / Metal / Glass)',
      items: ['Rinsed PET water bottles', 'Aluminum soda cans'],
      kg: 2.1,
      correct: true,
      conf: 97,
      pts: 65,
      feedback: 'Clean PET bottles and aluminum cans properly separated and crushed.',
      guidance: 'Keep caps loose or removed before placing in the blue compartment.',
    },
    {
      daysAgo: 12,
      selected: 'Organic / Food Waste',
      detected: 'Organic / Food Waste',
      items: ['Vegetable trimmings', 'Coffee grounds', 'Fruit peels'],
      kg: 1.8,
      correct: true,
      conf: 95,
      pts: 50,
      feedback: 'Pure compostable food scraps with no plastic wrap contamination.',
      guidance: 'Drain excess liquid to keep organic bins odor-free.',
    },
    {
      daysAgo: 10,
      selected: 'Paper & Cardboard',
      detected: 'General / Residual Waste',
      items: ['Greasy pizza box', 'Waxed paper cup'],
      kg: 1.1,
      correct: false,
      conf: 91,
      pts: 0,
      feedback: 'Oil-soaked cardboard and plastic-lined cups cannot be pulped with clean paper.',
      guidance:
        'Tear off the clean lid for Paper & Cardboard, and place greasy/lined portions into General Waste.',
    },
    {
      daysAgo: 9,
      selected: 'Paper & Cardboard',
      detected: 'Paper & Cardboard',
      items: ['Flattened shipping cartons', 'Clean kraft envelopes'],
      kg: 2.7,
      correct: true,
      conf: 98,
      pts: 75,
      feedback: 'Dry, flattened corrugated cardboard ready for bale compression.',
      guidance: 'Remove packing tape when possible for higher recycling yield.',
    },
    {
      daysAgo: 7,
      selected: 'Recyclables (Plastic / Metal / Glass)',
      detected: 'Recyclables (Plastic / Metal / Glass)',
      items: ['Glass condiment jars', 'Tin soup cans'],
      kg: 2.4,
      correct: true,
      conf: 96,
      pts: 70,
      feedback: 'Clean glass and steel food tins verified with zero food residue.',
      guidance: 'Great rinse quality. Keep broken glass wrapped separately.',
    },
    {
      daysAgo: 5,
      selected: 'Organic / Food Waste',
      detected: 'Organic / Food Waste',
      items: ['Tea leaves', 'Eggshells', 'Herb stems'],
      kg: 1.5,
      correct: true,
      conf: 94,
      pts: 45,
      feedback: 'Clean kitchen organics suitable for municipal biogas & compost conversion.',
      guidance: 'Continue using unbleached paper liners or bare collection caddies.',
    },
    {
      daysAgo: 3,
      selected: 'Recyclables (Plastic / Metal / Glass)',
      detected: 'Recyclables (Plastic / Metal / Glass)',
      items: ['HDPE detergent jugs', 'Clear PET trays'],
      kg: 1.9,
      correct: true,
      conf: 96,
      pts: 60,
      feedback: 'High-grade HDPE and PET plastics verified for closed-loop pelletizing.',
      guidance: 'Flatten jugs slightly to save truck compartment volume.',
    },
    {
      daysAgo: 1,
      selected: 'General / Residual Waste',
      detected: 'General / Residual Waste',
      items: ['Multi-layer snack wrappers', 'Used tissues'],
      kg: 0.9,
      correct: true,
      conf: 93,
      pts: 25,
      feedback: 'Non-recyclable composite film correctly isolated from clean recyclables.',
      guidance: 'Separating foil wrappers keeps your recyclables batch 100% pure.',
    },
  ];

  return entries.map((item, idx) => {
    const date = dateDaysAgo(item.daysAgo);
    return {
      id: `log-seed-${seedOffset}-${idx}`,
      date,
      timestamp: `${date}T08:${15 + idx * 5}:00.000Z`,
      selectedCategory: item.selected,
      detectedCategory: item.detected,
      detectedItems: item.items,
      weightKg: Number((item.kg + (seedOffset % 3) * 0.2).toFixed(1)),
      isCorrect: item.correct,
      confidence: item.conf,
      pointsEarned: item.pts,
      feedback: item.feedback,
      correctiveGuidance: item.guidance,
    };
  });
}

function buildInitialSchedule(offset: number): CollectionScheduleItem[] {
  return [
    {
      id: `sch-${offset}-1`,
      date: dateDaysAhead(1),
      timeWindow: '07:30 – 08:30',
      stream: 'Recyclables (Plastic / Metal / Glass)',
      truckUnit: 'TG-Hybrid Unit 04',
      status: 'En Route',
      estimatedKg: 3.2,
    },
    {
      id: `sch-${offset}-2`,
      date: dateDaysAhead(2),
      timeWindow: '06:45 – 07:45',
      stream: 'Organic / Food Waste',
      truckUnit: 'TG-Bio Unit 02',
      status: 'Scheduled',
      estimatedKg: 2.5,
    },
    {
      id: `sch-${offset}-3`,
      date: dateDaysAhead(4),
      timeWindow: '08:00 – 09:00',
      stream: 'Paper & Cardboard',
      truckUnit: 'TG-Hybrid Unit 04',
      status: 'Scheduled',
      estimatedKg: 3.8,
    },
    {
      id: `sch-${offset}-4`,
      date: dateDaysAhead(6),
      timeWindow: '10:00 – 11:30',
      stream: 'Hazardous & E-Waste',
      truckUnit: 'TG-SafeVault 01',
      status: 'Scheduled',
      estimatedKg: 1.2,
    },
  ];
}

interface StoreSchema {
  households: Record<string, HouseholdProfile>;
  peers: NeighborhoodPeer[];
}

function createInitialStore(): StoreSchema {
  const households: Record<string, HouseholdProfile> = {
    'GREEN-2026': {
      code: 'GREEN-2026',
      householdName: 'Villa Canopy A-12',
      residentName: 'Minh Anh Nguyen',
      address: '42 Xuan Thuy, Thao Dien',
      district: 'Thao Dien · District 2',
      coordinates: { lat: 10.8038, lng: 106.7347 },
      greenPoints: 860,
      habitStreakDays: 14,
      habitTargetDays: 21,
      monthlyBaseBillUsd: 24.0,
      monthlyEcoDiscountUsd: 7.4,
      neighborhoodAvgBillUsd: 22.8,
      neighborhoodAvgAccuracy: 84,
      logs14Days: buildInitialLogs(1),
      schedule: buildInitialSchedule(1),
      redeemedVouchers: [
        {
          id: 'vch-init-1',
          rewardId: 'rew-market-convenience',
          title: 'Fresh Corner Store Eco Pass',
          partner: 'CircleGreen Express',
          category: 'Supermarket',
          pointsSpent: 180,
          voucherCode: 'TG-CGE-8492',
          redeemedAt: dateDaysAgo(4),
        },
      ],
      joinedChallengeIds: ['chal-21-habit', 'chal-district-battle'],
    },
    'ECO-HIGH5': {
      code: 'ECO-HIGH5',
      householdName: 'HighFive Residence 05',
      residentName: 'Linh Tran',
      address: '18 Nguyen Van Huong, Thao Dien',
      district: 'Thao Dien · District 2',
      coordinates: { lat: 10.8091, lng: 106.7292 },
      greenPoints: 1120,
      habitStreakDays: 18,
      habitTargetDays: 21,
      monthlyBaseBillUsd: 24.0,
      monthlyEcoDiscountUsd: 9.2,
      neighborhoodAvgBillUsd: 22.8,
      neighborhoodAvgAccuracy: 84,
      logs14Days: buildInitialLogs(2),
      schedule: buildInitialSchedule(2),
      redeemedVouchers: [],
      joinedChallengeIds: ['chal-21-habit'],
    },
    'H5FH-101': {
      code: 'H5FH-101',
      householdName: 'Riverfront Apt 101',
      residentName: 'Quoc Bao Le',
      address: '101 Ton Dat Tien, Phu My Hung',
      district: 'Phu My Hung · District 7',
      coordinates: { lat: 10.7285, lng: 106.7186 },
      greenPoints: 640,
      habitStreakDays: 9,
      habitTargetDays: 21,
      monthlyBaseBillUsd: 26.0,
      monthlyEcoDiscountUsd: 5.5,
      neighborhoodAvgBillUsd: 24.1,
      neighborhoodAvgAccuracy: 81,
      logs14Days: buildInitialLogs(3),
      schedule: buildInitialSchedule(3),
      redeemedVouchers: [],
      joinedChallengeIds: ['chal-district-battle'],
    },
    'LEAF-204': {
      code: 'LEAF-204',
      householdName: 'Gardenia House 204',
      residentName: 'Thu Ha Pham',
      address: '204 Pasteur, District 3',
      district: 'Vo Thi Sau · District 3',
      coordinates: { lat: 10.7852, lng: 106.6912 },
      greenPoints: 940,
      habitStreakDays: 16,
      habitTargetDays: 21,
      monthlyBaseBillUsd: 23.0,
      monthlyEcoDiscountUsd: 8.1,
      neighborhoodAvgBillUsd: 21.9,
      neighborhoodAvgAccuracy: 86,
      logs14Days: buildInitialLogs(4),
      schedule: buildInitialSchedule(4),
      redeemedVouchers: [],
      joinedChallengeIds: ['chal-21-habit', 'chal-ewaste-drive'],
    },
    G5GREEN: {
      code: 'G5GREEN',
      householdName: 'G5 Test Residence',
      residentName: 'Trung Nguyen',
      address: '55 Nguyen Co Thach, Sala',
      district: 'Thu Thiem · Thu Duc',
      coordinates: { lat: 10.7745, lng: 106.7235 },
      greenPoints: 950,
      habitStreakDays: 15,
      habitTargetDays: 21,
      monthlyBaseBillUsd: 24.0,
      monthlyEcoDiscountUsd: 7.8,
      neighborhoodAvgBillUsd: 22.8,
      neighborhoodAvgAccuracy: 84,
      logs14Days: buildInitialLogs(5),
      schedule: buildInitialSchedule(5),
      redeemedVouchers: [],
      joinedChallengeIds: ['chal-21-habit'],
    },
  };

  const peers: NeighborhoodPeer[] = [
    {
      id: 'peer-1',
      name: 'Villa Orchid B-04',
      district: 'Thao Dien · District 2',
      accuracyRate: 96,
      recycledKg14d: 18.4,
      greenPoints: 1290,
      monthlyFeeUsd: 14.2,
    },
    {
      id: 'peer-2',
      name: 'HighFive Residence 05',
      district: 'Thao Dien · District 2',
      accuracyRate: 93,
      recycledKg14d: 16.9,
      greenPoints: 1120,
      monthlyFeeUsd: 14.8,
    },
    {
      id: 'peer-3',
      name: 'Banyan Terrace C-09',
      district: 'Phu My Hung · District 7',
      accuracyRate: 90,
      recycledKg14d: 15.2,
      greenPoints: 980,
      monthlyFeeUsd: 16.0,
    },
    {
      id: 'peer-4',
      name: 'Solaris Duplex 12',
      district: 'Vo Thi Sau · District 3',
      accuracyRate: 85,
      recycledKg14d: 12.7,
      greenPoints: 790,
      monthlyFeeUsd: 17.9,
    },
  ];

  return { households, peers };
}

// Data storage: Upstash Redis when configured, otherwise in memory.
// Vercel's filesystem is read-only, so nothing is written to disk.
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const householdKey = (code: string) => `truckgreen:household:${code}`;

const memoryStore: StoreSchema = createInitialStore();

async function redis(command: string[]): Promise<unknown> {
  const response = await fetch(REDIS_URL!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(command),
  });
  if (!response.ok) {
    throw new Error(`Redis request failed: ${response.status}`);
  }
  return ((await response.json()) as { result: unknown }).result;
}

const todayVN = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const TRASH_FEE = 80000; // VND per month

// Fee in VND, habit target = number of days in the current month
function normalize(store: StoreSchema): StoreSchema {
  const month = todayVN().slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  for (const h of Object.values(store.households)) {
    if (h.streakMonth && h.streakMonth !== month) {
      h.habitStreakDays = 0;
      h.feeCreditVnd = 0;
    }
    h.streakMonth = month;
    h.habitTargetDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
    h.habitStreakDays = Math.min(h.habitStreakDays, Number(todayVN().slice(8)));
    h.monthlyBaseBillUsd = TRASH_FEE;
    h.monthlyEcoDiscountUsd = h.feeCreditVnd || 0;
    h.neighborhoodAvgBillUsd = 72000;
  }
  store.peers.forEach((p, i) => (p.monthlyFeeUsd = 62000 + i * 4000));
  return store;
}

async function loadStore(): Promise<StoreSchema> {
  if (!REDIS_URL || !REDIS_TOKEN) return normalize(memoryStore);

  const initial = createInitialStore();
  const codes = Object.keys(initial.households);
  const saved = (await redis(['MGET', ...codes.map(householdKey)])) as Array<string | null>;
  codes.forEach((code, i) => {
    const raw = saved[i];
    if (raw) initial.households[code] = JSON.parse(raw) as HouseholdProfile;
  });
  return normalize(initial);
}

async function saveHousehold(household: HouseholdProfile): Promise<void> {
  if (!REDIS_URL || !REDIS_TOKEN) return;
  await redis(['SET', householdKey(household.code), JSON.stringify(household)]);
}

function pruneToTwoWeeks(logs: SortingLogEntry[]): SortingLogEntry[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 31);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  return logs.filter((entry) => entry.date >= cutoffStr);
}

function buildDashboardPayload(store: StoreSchema, code: string) {
  const household = store.households[code];
  household.logs14Days = pruneToTwoWeeks(household.logs14Days);

  const totalLogs = household.logs14Days.length;
  const correctLogs = household.logs14Days.filter((l) => l.isCorrect).length;
  const accuracyRate = totalLogs > 0 ? Math.round((correctLogs / totalLogs) * 100) : 100;
  const recycledKg14d = Number(
    household.logs14Days
      .filter((l) => l.isCorrect && l.selectedCategory !== 'General / Residual Waste')
      .reduce((acc, l) => acc + l.weightKg, 0)
      .toFixed(1),
  );
  const currentMonthlyFee = Number(
    Math.max(0, household.monthlyBaseBillUsd - household.monthlyEcoDiscountUsd).toFixed(2),
  );

  const peersWithoutCurrent = store.peers.filter((p) => p.name !== household.householdName);
  const leaderboard: NeighborhoodPeer[] = [
    ...peersWithoutCurrent,
    {
      id: `household-${household.code}`,
      name: `${household.householdName} (You)`,
      district: household.district,
      accuracyRate,
      recycledKg14d,
      greenPoints: household.greenPoints,
      monthlyFeeUsd: currentMonthlyFee,
      isCurrentHousehold: true,
    },
  ].sort((a, b) => b.greenPoints - a.greenPoints);

  const challenges: CommunityChallenge[] = BASE_CHALLENGES.map((c) => ({
    ...c,
    joined: household.joinedChallengeIds.includes(c.id),
    participantsCount: household.joinedChallengeIds.includes(c.id)
      ? c.participantsCount + 1
      : c.participantsCount,
  }));

  return {
    household,
    rewardsCatalog: REWARDS_CATALOG,
    challenges,
    leaderboard,
  };
}

const app = express();
app.use(express.json({ limit: '4mb' }));

// Load the latest data for every API request
app.use('/api', async (_req, res, next) => {
  try {
    res.locals.store = await loadStore();
    next();
  } catch (error) {
    next(error);
  }
});

// Flowchart Login Endpoint
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const lang = req.body?.lang === 'vi' ? 'vi' : 'en';
    if (!rawCode || !store.households[rawCode]) {
      return res.status(401).json({
        ok: false,
        message:
          lang === 'vi'
            ? 'Xin lỗi, hiện mã code đã sai hoặc chưa được kích hoạt, vui lòng liên hệ đến các bên liên quan: truckgreenhighfive@gmail.com để được xử lý.'
            : 'Sorry, your code is incorrect or not yet activated. Please contact the relevant team: truckgreenhighfive@gmail.com for assistance.',
      });
    }

    return res.json({
      ok: true,
      message:
        lang === 'vi'
          ? 'Bạn đã đăng nhập thành công, GreenTruck Platform xin chào'
          : 'You have successfully logged in, GreenTruck Platform welcomes you',
      data: buildDashboardPayload(store, rawCode),
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/household/:code', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const code = (req.params.code || '').trim().toUpperCase();
    if (!store.households[code]) {
      return res.status(404).json({ ok: false, message: 'Invalid Green Code.' });
    }
    return res.json({ ok: true, data: buildDashboardPayload(store, code) });
  } catch (error) {
    next(error);
  }
});

// Feature 1: Single-step AI Waste Scan (auto-classifies to Recyclables + Bin Color without paid API key)
app.post('/api/verify-waste', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
      const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
      const userWeightKg = Number(req.body?.weightKg);
      const lang = req.body?.lang === 'vi' ? 'vi' : 'en';

      if (!code || !store.households[code]) {
        return res.status(401).json({ ok: false, message: 'Unauthorized Green Code.' });
      }
      if (!imageBase64) {
        return res.status(400).json({
          ok: false,
          message:
            lang === 'vi'
              ? 'Vui lòng chụp hoặc tải ảnh rác lên.'
              : 'Please capture or upload a waste photo.',
        });
      }

      const defaultDetectedCategory: WasteCategory = 'Recyclables (Plastic / Metal / Glass)';
      const selectedCategory: WasteCategory =
        typeof req.body?.selectedCategory === 'string' && req.body.selectedCategory.trim()
          ? (req.body.selectedCategory as WasteCategory)
          : defaultDetectedCategory;

      const parsed = {
        isCorrect: true,
        detectedItems:
          lang === 'vi'
            ? ['Chai nhựa PET', 'Lon nhôm nước giải khát', 'Vật chứa tái chế sạch']
            : ['PET plastic bottles', 'Aluminum beverage cans', 'Clean recyclable containers'],
        actualCategory:
          lang === 'vi' ? 'Rác tái chế (Nhựa / Kim loại / Thủy tinh)' : defaultDetectedCategory,
        binColor: 'blue' as const,
        binColorLabel: lang === 'vi' ? 'Thùng màu Xanh dương (Blue Bin)' : 'Blue Bin (Recyclables)',
        binCompartment: lang === 'vi' ? 'Khoang số 1 · Rác tái chế' : 'Compartment 1 · Recyclables',
        confidence: 96,
        estimatedWeightKg: 1.5,
        feedback:
          lang === 'vi'
            ? 'AI nhận diện đây là Rác tái chế. Hãy bỏ vào Thùng màu Xanh dương (Khoang số 1).'
            : 'AI classified this as Recyclables. Please place it in the Blue Bin (Compartment 1).',
        correctiveGuidance:
          lang === 'vi'
            ? 'Hãy đổ sạch chất lỏng còn dư, tráng sơ chai lọ cho khô ráo rồi bỏ trực tiếp vào Thùng màu Xanh dương (1. Recyclables).'
            : 'Empty any remaining liquid, give containers a quick rinse, and drop them straight into the Blue Bin (1. Recyclables).',
      };

      const household = store.households[code];
      const finalWeight =
        Number.isFinite(userWeightKg) && userWeightKg > 0
          ? Number(userWeightKg.toFixed(2))
          : Number(parsed.estimatedWeightKg.toFixed(2));

      // Daily check-in: only the first scan of the day earns 10 points (= 1,000 VND)
      const todayStr = todayVN();
      const firstToday = household.lastCheckIn !== todayStr;
      const basePoints = firstToday ? 10 : 0;
      if (firstToday) {
        household.lastCheckIn = todayStr;
        household.greenPoints += basePoints;
        household.habitStreakDays = Math.min(household.habitTargetDays, household.habitStreakDays + 1);
      }
      parsed.feedback += firstToday
        ? lang === 'vi' ? ' Điểm danh thành công: +10 điểm (1.000đ).' : ' Checked in: +10 points (1,000 VND).'
        : lang === 'vi' ? ' Hôm nay bạn đã điểm danh, lần quét này không tính điểm.' : ' Already checked in today, no points for this scan.';

      const logEntry: SortingLogEntry = {
        id: `log-${Date.now()}`,
        date: todayStr,
        timestamp: new Date().toISOString(),
        selectedCategory,
        detectedCategory: parsed.actualCategory,
        detectedItems: parsed.detectedItems,
        weightKg: finalWeight,
        isCorrect: parsed.isCorrect,
        confidence: parsed.confidence,
        pointsEarned: basePoints,
        feedback: parsed.feedback,
        correctiveGuidance: parsed.correctiveGuidance,
      };

      household.logs14Days = pruneToTwoWeeks([logEntry, ...household.logs14Days]);
      await saveHousehold(household);

      return res.json({
        ok: true,
        verification: {
          ...parsed,
          estimatedWeightKg: finalWeight,
          pointsEarned: basePoints,
        },
        logEntry,
        data: buildDashboardPayload(store, code),
      });
    } catch (error) {
      console.error('Error in /api/verify-waste:', error);
      return res.status(500).json({ ok: false, message: 'Unable to verify waste photo.' });
    }
  } catch (error) {
    next(error);
  }
});

// Feature 2: Add Smart Pickup Schedule
app.post('/api/schedule', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const date = addDays(todayVN(), 1);
    const timeWindow = typeof req.body?.timeWindow === 'string' ? req.body.timeWindow : '';
    const stream = req.body?.stream as WasteCategory;
    const estimatedKg = Number(req.body?.estimatedKg) || 2.0;

    if (!code || !store.households[code]) {
      return res.status(401).json({ ok: false, message: 'Unauthorized Green Code.' });
    }
    if (!date || !timeWindow || !stream) {
      return res.status(400).json({ ok: false, message: 'Missing schedule fields.' });
    }

    const truckMap: Record<WasteCategory, string> = {
      'Recyclables (Plastic / Metal / Glass)': 'TG-Hybrid Unit 04',
      'Organic / Food Waste': 'TG-Bio Unit 02',
      'Paper & Cardboard': 'TG-Hybrid Unit 04',
      'General / Residual Waste': 'TG-Compactor 07',
      'Hazardous & E-Waste': 'TG-SafeVault 01',
    };

    const newItem: CollectionScheduleItem = {
      id: `sch-${Date.now()}`,
      date,
      timeWindow,
      stream,
      truckUnit: truckMap[stream] || 'TG-Hybrid Unit 01',
      status: 'Scheduled',
      estimatedKg: Number(estimatedKg.toFixed(1)),
    };

    store.households[code].schedule = [newItem, ...store.households[code].schedule].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    await saveHousehold(store.households[code]);

    return res.json({ ok: true, data: buildDashboardPayload(store, code) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/schedule/urgent', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const code = String(req.body?.code || '').toUpperCase();
    const item = store.households[code]?.schedule.find((i) => i.id === req.body?.id);
    if (!item) return res.status(404).json({ ok: false, message: 'Booking not found.' });
    item.date = todayVN();
    item.urgent = true;
    await saveHousehold(store.households[code]);
    res.json({ ok: true, data: buildDashboardPayload(store, code) });
  } catch (error) {
    next(error);
  }
});

// B2B / B2G portals (demo access codes)
type Ticket = {
  id: string; date: string; topic: string; priority: 'normal' | 'urgent'; text: string;
  status: 'pending' | 'approved' | 'rejected'; reply: string;
};
let ticketsMemory: Ticket[] = [];
async function loadTickets(): Promise<Ticket[]> {
  if (!REDIS_URL || !REDIS_TOKEN) return ticketsMemory;
  return JSON.parse(((await redis(['GET', 'greentruck:tickets'])) as string) || '[]');
}
async function saveTickets(t: Ticket[]) {
  ticketsMemory = t;
  if (REDIS_URL && REDIS_TOKEN) await redis(['SET', 'greentruck:tickets', JSON.stringify(t)]);
}

function monthKg(h: HouseholdProfile) {
  const month = todayVN().slice(0, 7);
  const kg = h.logs14Days.filter((l) => l.date.startsWith(month)).reduce((a, l) => a + l.weightKg, 0);
  return Number(kg.toFixed(1));
}

// real bookings carry a timestamp in their id; demo rows count as oldest
const bookedAt = (id: string) => Number(/^sch-(\d{13})$/.exec(id)?.[1] || 0);
const invoiceOf = (h: HouseholdProfile) => (h.invoiceMonth === todayVN().slice(0, 7) ? h.invoiceStatus || 'unpaid' : 'unpaid');

async function portalData(store: StoreSchema, role: 'B2B' | 'B2G') {
  const month = todayVN().slice(0, 7);
  const hs = Object.values(store.households);
  const areaMap: Record<string, Record<string, number>> = {};
  for (const h of hs) {
    const a = (areaMap[h.district] ||= {});
    for (const l of h.logs14Days.filter((x) => x.date.startsWith(month)))
      a[l.selectedCategory] = Number(((a[l.selectedCategory] || 0) + l.weightKg).toFixed(1));
  }
  const areas = Object.entries(areaMap).map(([district, byCategory]) => ({
    district, byCategory,
    kg: Number(Object.values(byCategory).reduce((x, y) => x + y, 0).toFixed(1)),
  }));
  const daily = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(todayVN(), i - 13);
    const byDistrict: Record<string, number> = {};
    for (const h of hs)
      byDistrict[h.district] = Number(((byDistrict[h.district] || 0) + h.logs14Days.filter((l) => l.date === date).reduce((x, l) => x + l.weightKg, 0)).toFixed(1));
    return { date, byDistrict };
  });
  const base = { month, areas, daily, tickets: await loadTickets() };
  if (role === 'B2G') return base; // government view: waste data only, no cash flow
  return {
    ...base,
    households: hs.map((h) => ({
      code: h.code, name: h.householdName, district: h.district, kg: monthKg(h),
      fee: h.monthlyBaseBillUsd, credit: h.monthlyEcoDiscountUsd,
      due: h.monthlyBaseBillUsd - h.monthlyEcoDiscountUsd,
      status: invoiceOf(h), paidAt: h.paidAt || '',
    })),
    schedule: hs
      .flatMap((h) => h.schedule.map((i) => ({ ...i, name: h.householdName, district: h.district })))
      .sort((a, b) => bookedAt(b.id) - bookedAt(a.id) || b.date.localeCompare(a.date)),
  };
}

app.post('/api/portal', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const { code, action, household, status, text, topic, priority, id, reply } = req.body || {};
    if (code !== 'B2B' && code !== 'B2G') return res.status(401).json({ ok: false, message: 'Invalid code.' });
    const h = store.households[household];
    if (code === 'B2B' && action === 'invoice' && h && ['unpaid', 'paid', 'invoiced'].includes(status)) {
      h.invoiceMonth = todayVN().slice(0, 7);
      h.invoiceStatus = status;
      h.paidAt = status === 'unpaid' ? '' : h.paidAt || todayVN();
      await saveHousehold(h);
    }
    if (code === 'B2B' && action === 'ticket' && String(text || '').trim()) {
      const t: Ticket = {
        id: `tk-${Date.now()}`, date: todayVN(), topic: String(topic || 'other'),
        priority: priority === 'urgent' ? 'urgent' : 'normal', text: String(text).slice(0, 600),
        status: 'pending', reply: '',
      };
      await saveTickets([t, ...(await loadTickets())].slice(0, 50));
    }
    if (code === 'B2G' && action === 'review' && ['approved', 'rejected'].includes(status)) {
      await saveTickets((await loadTickets()).map((t) => (t.id === id ? { ...t, status, reply: String(reply || '').slice(0, 400) } : t)));
    }
    res.json({ ok: true, data: await portalData(store, code) });
  } catch (error) {
    next(error);
  }
});

// Feature 2: Update Neighborhood Location / Geolocation
app.patch('/api/household/:code/location', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const code = (req.params.code || '').trim().toUpperCase();
    if (!store.households[code]) {
      return res.status(404).json({ ok: false, message: 'Household not found.' });
    }
    const district = typeof req.body?.district === 'string' ? req.body.district.trim() : '';
    const lat = typeof req.body?.lat === 'number' ? req.body.lat : null;
    const lng = typeof req.body?.lng === 'number' ? req.body.lng : null;

    if (district) {
      store.households[code].district = district;
    }
    if (lat !== null && lng !== null) {
      store.households[code].coordinates = { lat, lng };
    }
    await saveHousehold(store.households[code]);

    return res.json({ ok: true, data: buildDashboardPayload(store, code) });
  } catch (error) {
    next(error);
  }
});

// Feature 3: Redeem Green Points for Partner Rewards
app.post('/api/rewards/redeem', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const rewardId = typeof req.body?.rewardId === 'string' ? req.body.rewardId : '';

    if (!code || !store.households[code]) {
      return res.status(401).json({ ok: false, message: 'Unauthorized Green Code.' });
    }
    const reward = REWARDS_CATALOG.find((r) => r.id === rewardId);
    if (!reward) {
      return res.status(404).json({ ok: false, message: 'Reward not found.' });
    }

    const household = store.households[code];
    if (household.greenPoints < reward.pointsCost) {
      return res.status(400).json({
        ok: false,
        message: `You need ${reward.pointsCost - household.greenPoints} more Green Points to redeem this reward.`,
      });
    }

    household.greenPoints -= reward.pointsCost;
    const voucherCode = `TG-${reward.partner.slice(0, 3).toUpperCase()}-${Math.floor(
      1000 + Math.random() * 9000,
    )}`;

    household.redeemedVouchers.unshift({
      id: `vch-${Date.now()}`,
      rewardId: reward.id,
      title: reward.title,
      partner: reward.partner,
      category: reward.category,
      pointsSpent: reward.pointsCost,
      voucherCode,
      redeemedAt: new Date().toISOString().slice(0, 10),
    });

    if (reward.id === 'rew-trash-fee') {
      household.feeCreditVnd = household.monthlyEcoDiscountUsd = Number(
        Math.min(
          household.monthlyBaseBillUsd,
          household.monthlyEcoDiscountUsd + reward.pointsCost * 100,
        ).toFixed(2),
      );
    }

    await saveHousehold(household);
    return res.json({ ok: true, voucherCode, data: buildDashboardPayload(store, code) });
  } catch (error) {
    next(error);
  }
});

// Feature 3: Join Community Challenge
app.post('/api/challenges/join', async (req, res, next) => {
  try {
    const store = res.locals.store as StoreSchema;
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const challengeId = typeof req.body?.challengeId === 'string' ? req.body.challengeId : '';

    if (!code || !store.households[code]) {
      return res.status(401).json({ ok: false, message: 'Unauthorized Green Code.' });
    }
    const challenge = BASE_CHALLENGES.find((c) => c.id === challengeId);
    if (!challenge) {
      return res.status(404).json({ ok: false, message: 'Challenge not found.' });
    }

    const household = store.households[code];
    if (!household.joinedChallengeIds.includes(challengeId)) {
      household.joinedChallengeIds.push(challengeId);
      household.greenPoints += 30; // Welcome participation boost
      await saveHousehold(household);
    }

    return res.json({ ok: true, data: buildDashboardPayload(store, code) });
  } catch (error) {
    next(error);
  }
});

// Bottom-Left Robot Truck Mascot Assistant (built-in smart sorting replies without paid API dependency)
app.post('/api/mascot/ask', (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const householdName =
    typeof req.body?.householdName === 'string' ? req.body.householdName : 'Neighbor';
  const lang = req.body?.lang === 'vi' ? 'vi' : 'en';
  if (!message) {
    return res.status(400).json({ ok: false, message: 'Empty message.' });
  }

  const lower = message.toLowerCase();

  if (lang === 'vi') {
    let reply = `Bíp-bíp! Rất vui được trò chuyện cùng ${householdName}! Bạn có thể tải ảnh lên mục Quét AI để xác nhận Rác tái chế và duy trì chuỗi thói quen 21 ngày nhé.`;
    if (lower.includes('ổn') || lower.includes('tốt') || lower.includes('great')) {
      reply = `Tuyệt vời ${householdName}! Hãy tiếp tục rửa sạch vỏ chai nhựa và lon kim loại để mỗi lần quét đều cộng Điểm Xanh và giảm hóa đơn rác tháng nhé.`;
    } else if (lower.includes('pizza') || lower.includes('dầu') || lower.includes('greasy')) {
      reply =
        'Với hộp pizza dính dầu mỡ: bạn hãy xé phần nắp sạch bỏ vào Giấy & Bìa carton, còn phần đáy dính dầu thì cho vào Rác thải thông thường để không làm hỏng mẻ giấy tái chế.';
    } else if (lower.includes('code') || lower.includes('mã')) {
      reply =
        'Mã code Xanh dùng để đăng nhập vào hệ thống hộ gia đình! Bạn có thể thử mã G5Green hoặc GREEN-2026, hoặc liên hệ truckgreenhighfive@gmail.com để kích hoạt.';
    } else if (lower.includes('truckgreen') || lower.includes('highfive')) {
      reply =
        'GreenTruck của team HighFiveFlyHigh kết hợp xe tải thu gom đa ngăn thông minh cùng nền tảng số giúp xác minh phân loại, theo dõi 14 ngày và tích điểm đổi quà xanh.';
    } else if (lower.includes('hữu cơ') || lower.includes('thực phẩm')) {
      reply =
        'Thức ăn thừa, vỏ trái cây, bã trà/cà phê bỏ vào Rác hữu cơ — nhớ tách riêng khỏi túi nilon nhé!';
    } else if (lower.includes('thưởng') || lower.includes('điểm') || lower.includes('quà')) {
      reply =
        'Mỗi lần phân loại đúng bạn được cộng Điểm Xanh! Hãy vào mục Đổi thưởng để đổi giảm giá hóa đơn điện nước, phiếu siêu thị và ưu đãi đối tác địa phương.';
    }
    return res.json({ ok: true, reply });
  }

  let reply = `Beep-boop! Glad to hear from you, ${householdName}! Upload any waste photo in the AI Scanner to verify Recyclables and build your 21-day green habit.`;

  if (lower.includes('great') || lower.includes('good') || lower.includes('fine')) {
    reply = `Awesome news, ${householdName}! Keep rinsing your plastic and metal recyclables—every verified scan boosts your Green Points and lowers your monthly waste bill.`;
  } else if (lower.includes('pizza') || lower.includes('greasy')) {
    reply =
      'Tear off the clean top lid of the pizza box for Paper & Cardboard, and place the greasy bottom half into General / Residual Waste so it does not contaminate clean paper.';
  } else if (lower.includes('green code') || lower.includes('code')) {
    reply =
      'Your Green Code unlocks your household dashboard! Try G5Green or GREEN-2026 to sign in, or email truckgreenhighfive@gmail.com if your code needs activation.';
  } else if (
    lower.includes('truckgreen') ||
    lower.includes('about') ||
    lower.includes('highfive')
  ) {
    reply =
      'GreenTruck by team HighFiveFlyHigh combines multi-compartment sorting trucks with this resident platform to verify sorting, track 14-day progress, and reward eco-friendly habits.';
  } else if (lower.includes('organic') || lower.includes('food')) {
    reply =
      'Food scraps, fruit peels, coffee grounds, and eggshells go into Organic / Food Waste—just keep plastic bags and wrappers out!';
  } else if (lower.includes('reward') || lower.includes('point') || lower.includes('voucher')) {
    reply =
      'You earn Green Points on every verified sorting scan and challenge! Redeem them in the Rewards tab for utility bill rebates, supermarket vouchers, and local partner discounts.';
  }

  return res.json({ ok: true, reply });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ ok: false, message: 'Server error. Please try again.' });
});

export default app;
