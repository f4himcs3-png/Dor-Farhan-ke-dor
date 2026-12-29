export type GamePhase = 'title' | 'intro' | 'playing' | 'paused' | 'gameover';

export type PowerUpType = 'umbrella' | 'magnet' | 'shield' | 'pickle';

export type RoomKind = 'living' | 'dining' | 'kitchen' | 'bedroom' | 'veranda' | 'courtyard';

export const ROOM_LABELS: Record<RoomKind, string> = {
  living: 'বসার ঘর',
  dining: 'খাবার ঘর',
  kitchen: 'রান্নাঘর',
  bedroom: 'শোবার ঘর',
  veranda: 'বারান্দা',
  courtyard: 'উঠান',
};

export type ObstacleKind =
  | 'sofa'
  | 'table'
  | 'clothesline'
  | 'curtain'
  | 'almirah'
  | 'fridge'
  | 'cooking_pot'
  | 'chicken';

export type DeathReason = 'spill' | ObstacleKind;

export type QualityLevel = 'low' | 'medium' | 'high';

export type OutfitId = 'saffron' | 'indigo' | 'emerald' | 'crimson';

export interface CourierOutfit {
  id: OutfitId;
  name: string;
  cost: number;
  kurtaHex: number;
  scarfHex: number;
  trousersHex: number;
  satchelHex: number;
  swatchPrimary: string;
  swatchAccent: string;
}

export const COURIER_OUTFITS: readonly CourierOutfit[] = [
  {
    id: 'saffron',
    name: 'ফারহানের ক্লাসিক',
    cost: 0,
    kurtaHex: 0x0f828a,
    scarfHex: 0xffffff,
    trousersHex: 0x36383b,
    satchelHex: 0x7c5436,
    swatchPrimary: '#0f828a',
    swatchAccent: '#36383b',
  },
  {
    id: 'indigo',
    name: 'বর্ষার নীল',
    cost: 60,
    kurtaHex: 0x3f63a3,
    scarfHex: 0xffe0a8,
    trousersHex: 0x2e3440,
    satchelHex: 0x875633,
    swatchPrimary: '#3f63a3',
    swatchAccent: '#ffd275',
  },
  {
    id: 'emerald',
    name: 'সবুজ বাগান',
    cost: 120,
    kurtaHex: 0x2c8a5e,
    scarfHex: 0xf7efe0,
    trousersHex: 0x3b2f28,
    satchelHex: 0xa67a45,
    swatchPrimary: '#2c8a5e',
    swatchAccent: '#f7e3be',
  },
  {
    id: 'crimson',
    name: 'ঈদের সোনালি',
    cost: 220,
    kurtaHex: 0xd98520,
    scarfHex: 0xfff5e4,
    trousersHex: 0x262e3d,
    satchelHex: 0x6e3a20,
    swatchPrimary: '#d98520',
    swatchAccent: '#fff0d4',
  },
] as const;

export type MissionMetric =
  | 'parcels_total'
  | 'gaps_total'
  | 'nets_total'
  | 'slides_total'
  | 'powerups_total'
  | 'distance_run'
  | 'streak_best';

export interface MissionDef {
  id: string;
  label: string;
  metric: MissionMetric;
  target: number;
  reward: number;
}

export const MISSION_DEFS: readonly MissionDef[] = [
  { id: 'm_parcels_30', label: '৩০টি কয়েন জমাও', metric: 'parcels_total', target: 30, reward: 40 },
  { id: 'm_slides_10', label: '১০ বার স্লাইড করো', metric: 'slides_total', target: 10, reward: 45 },
  { id: 'm_gaps_10', label: '১০টি পানির দাগ লাফিয়ে পার হও', metric: 'gaps_total', target: 10, reward: 50 },
  { id: 'm_nets_10', label: '১০টি পর্দার নিচ দিয়ে স্লাইড করো', metric: 'nets_total', target: 10, reward: 45 },
  { id: 'm_dist_350', label: 'ঘরে ৩৫০ মি. দৌড়াও', metric: 'distance_run', target: 350, reward: 45 },
  { id: 'm_streak_12', label: '১২ কম্বো অর্জন করো', metric: 'streak_best', target: 12, reward: 50 },
  { id: 'm_powerups_6', label: '৬টি পাওয়ার-আপ নাও', metric: 'powerups_total', target: 6, reward: 60 },
  { id: 'm_parcels_100', label: '১০০টি কয়েন জমাও', metric: 'parcels_total', target: 100, reward: 80 },
  { id: 'm_gaps_25', label: '২৫টি পানির দাগ লাফিয়ে পার হও', metric: 'gaps_total', target: 25, reward: 90 },
  { id: 'm_dist_800', label: 'ঘরে ৮০০ মি. দৌড়াও', metric: 'distance_run', target: 800, reward: 95 },
] as const;

export interface MissionViewState {
  id: string;
  label: string;
  progress: number;
  target: number;
  reward: number;
  completed: boolean;
}

export interface MissionStats {
  parcelsTotal: number;
  gapsTotal: number;
  netsTotal: number;
  slidesTotal: number;
  powerupsTotal: number;
  bestRunDistance: number;
  bestStreak: number;
  completedIds: string[];
}

export interface ActivePowerUpState {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface SpeechBubbleState {
  visible: boolean;
  text: string;
  xPct: number;
  yPct: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  distance: number;
  parcels: number;
  bankParcels: number;
  streak: number;
  bestStreak: number;
  multiplier: number;
  streakProgress: number;
  speedKmh: number;
  roomKind: RoomKind;
  roomLabel: string;
  deathReason: DeathReason | null;
  muted: boolean;
  activePowerUps: ActivePowerUpState[];
  pickupBanner: string | null;
  pickupBannerKey: number;
  tutorialPrompt: string | null;
  missions: MissionViewState[];
  completedInRun: number;
  unlockedOutfits: OutfitId[];
  equippedOutfit: OutfitId;
  speechBubble: SpeechBubbleState | null;
  ammuClose: boolean;
  ammuDangerPct: number;
  sandalWarningLane: number | null;
  quality: QualityLevel;
  activeQuality: QualityLevel;
  autoQuality: boolean;
  webglError: string | null;
}

export const GAME_CONSTANTS = {
  LANE_WIDTH: 2.65,
  LANES: [-2.65, 0, 2.65] as const,
  WALL_HALF_WIDTH: 5.05,
  CEILING_Y: 5.35,
  DECK_TOP_Y: 0,

  BASE_SPEED: 11.8,
  EASY_WINDOW_SEC: 30.0,
  EASY_END_SPEED: 13.8,
  MAX_SPEED: 29.0,
  SPEED_RAMP_PER_SEC: 0.24,

  GRAVITY: 35.0,
  JUMP_VELOCITY: 13.6,
  GLIDE_GRAVITY: 7.5,
  GLIDE_MAX_FALL: -3.1,
  FAST_DROP_VELOCITY: -18.5,

  PLAYER_STAND_HEIGHT: 1.82,
  PLAYER_SLIDE_HEIGHT: 0.68,
  PLAYER_HALF_WIDTH: 0.42,
  PLAYER_HALF_DEPTH: 0.36,

  SLIDE_DURATION: 0.72,
  COYOTE_TIME: 0.13,
  INPUT_BUFFER_TIME: 0.16,
  LANE_DAMP_LAMBDA: 15.5,

  ROOM_LENGTH: 18.0,

  PARCEL_POINTS: 25,
  STREAK_WINDOW: 5.2,
  STREAK_TIERS: [
    { min: 0, mult: 1 },
    { min: 5, mult: 2 },
    { min: 12, mult: 3 },
    { min: 22, mult: 4 },
    { min: 35, mult: 5 },
  ] as const,

  POWERUP_DURATIONS: {
    umbrella: 9.0,
    magnet: 10.0,
    shield: 16.0,
    pickle: 6.5,
  } as const,

  MAGNET_RADIUS: 6.4,
  SKY_CYCLE_METERS: 950,
} as const;

export const STORAGE_KEYS = {
  BEST_SCORE: 'ghat_runner_best_score_v1',
  BEST_STREAK: 'ghat_runner_best_streak_v1',
  MUTED: 'ghat_runner_muted_v1',
  BANK_PARCELS: 'ghat_runner_bank_parcels_v1',
  UNLOCKED_OUTFITS: 'ghat_runner_outfits_v1',
  EQUIPPED_OUTFIT: 'ghat_runner_equipped_outfit_v1',
  MISSION_STATS: 'ghat_runner_missions_v1',
  TUTORIAL_DONE: 'ghat_runner_tutorial_done_v1',
  QUALITY: 'chase_farhan_quality_v1',
  AUTO_QUALITY: 'chase_farhan_auto_quality_v1',
} as const;
