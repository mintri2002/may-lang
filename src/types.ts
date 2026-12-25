export type GamePhase = 'IDLE' | 'DESCENDING' | 'TURNAROUND' | 'ASCENDING' | 'SUMMARY';

export type Rarity = 'common' | 'rare' | 'legendary' | 'special';

export type MapId = 'sunset_bay' | 'rain_forest' | 'sakura_isle' | 'nebula_sea';

export type WeatherId = 'clear' | 'drizzle' | 'full_moon' | 'star_shower';

export type RodId =
  | 'bamboo'
  | 'silver_silk'
  | 'warm_lantern'
  | 'rain_crystal'
  | 'sakura_bloom'
  | 'nebula_star';

export type BoatId =
  | 'crescent'
  | 'paper_lantern'
  | 'cloud_sail'
  | 'sakura_barge'
  | 'nebula_ark';

export type CompanionId = 'none' | 'cloud_cat' | 'night_owl' | 'star_fox';

export type OutfitId =
  | 'traveler'
  | 'raincoat'
  | 'sakura_kimono'
  | 'star_witch'
  | 'sky_captain'
  | 'nebula_spirit';

export type BaseUpgradeKey = 'line' | 'lantern' | 'glide';

export type CreatureVisualShape =
  | 'cloud_fish'
  | 'dragonfly'
  | 'paper_crane'
  | 'jelly'
  | 'lantern_fish'
  | 'moth'
  | 'star_fish'
  | 'crescent'
  | 'whale'
  | 'aurora_bird'
  | 'bottle'
  | 'frog'
  | 'koi'
  | 'turtle'
  | 'umbrella'
  | 'octopus'
  | 'dragon'
  | 'fox_origami'
  | 'sky_lantern';

export type AmbientParticleKind = 'motes' | 'rain' | 'petals' | 'stardust';
export type AudioMood = 'warm' | 'rain' | 'sakura' | 'cosmic';

export interface SpecialCondition {
  hint: string;
  weather?: WeatherId[];
  requiredRods?: RodId[];
  minRingsPassed?: number;
  noCloudHits?: boolean;
  requireCompanion?: boolean;
  minDepthReached?: number;
}

export interface CreatureDef {
  id: string;
  mapId: MapId;
  name: string;
  rarity: Rarity;
  shape: CreatureVisualShape;
  minDepth: number;
  maxDepth: number;
  value: number;
  size: number;
  speed: number;
  minCm: number;
  maxCm: number;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  lore: string;
  specialCondition?: SpecialCondition;
}

export interface StratumDef {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  startDepth: number;
  topColor: string;
  bottomColor: string;
}

export interface MapDef {
  id: MapId;
  name: string;
  shortName: string;
  subtitle: string;
  requiredBoatId: BoatId;
  ambientParticle: AmbientParticleKind;
  cloudTintDay: string;
  cloudTintDeep: string;
  audioMood: AudioMood;
  previewGradient: string;
  strata: StratumDef[];
}

export interface WeatherDef {
  id: WeatherId;
  name: string;
  icon: string;
  desc: string;
}

export interface RodDef {
  id: RodId;
  name: string;
  cost: number;
  perkText: string;
  rodColor: string;
  lineColor: string;
  lureColor: string;
  bonusDepth: number;
  bonusRadius: number;
  bonusCapacity: number;
  bonusSteer: number;
  bonusRingDepth: number;
  rareBoost: number;
  shinyMultiplier: number;
  cloudShield: boolean;
}

export interface BoatDef {
  id: BoatId;
  name: string;
  tier: number;
  cost: number;
  perkText: string;
  unlocksMapId?: MapId;
  hullColor: string;
  trimColor: string;
  accentColor: string;
  bonusStardustPct: number;
  bonusCapacity: number;
}

export interface CompanionDef {
  id: Exclude<CompanionId, 'none'>;
  name: string;
  cost: number;
  perkText: string;
  color: string;
  accentColor: string;
  bonusStardustPct: number;
  rareBoost: number;
  shinyBoost: number;
}

export interface OutfitDef {
  id: OutfitId;
  name: string;
  desc: string;
  cost: number;
  cloakColor: string;
  accentColor: string;
  hatColor: string;
  hairColor: string;
}

export interface BaseUpgradeDef {
  key: BaseUpgradeKey;
  name: string;
  desc: string;
  costs: number[];
  getStatLabel: (level: number) => string;
  getNextLabel: (level: number) => string;
}

export interface MilestoneDef {
  id: string;
  target: number;
  reward: number;
  label: string;
}

export interface CreatureCollectionRecord {
  count: number;
  bestCm: number;
  hasCrown: boolean;
  hasShiny: boolean;
}

export interface ActiveCreature {
  uid: number;
  def: CreatureDef;
  x: number;
  y: number;
  vx: number;
  bobPhase: number;
  bobAmp: number;
  facing: number;
  caught: boolean;
  orbitAngle: number;
  orbitDist: number;
  catchAnim: number;
  cm: number;
  isCrown: boolean;
  isShiny: boolean;
  isNew: boolean;
  isSpecialSpawn: boolean;
}

export type WindFeatureKind = 'star_ring' | 'cloud_puff';

export interface WindFeature {
  uid: number;
  kind: WindFeatureKind;
  x: number;
  y: number;
  radius: number;
  triggered: boolean;
  triggerAnim: number;
  phase: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  glow: boolean;
}

export interface SaveData {
  version: 2;
  stardust: number;
  currentMap: MapId;
  currentWeather: WeatherId;
  castsSinceWeatherShift: number;
  equippedRod: RodId;
  ownedRods: RodId[];
  equippedBoat: BoatId;
  ownedBoats: BoatId[];
  equippedCompanion: CompanionId;
  ownedCompanions: Exclude<CompanionId, 'none'>[];
  equippedOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  upgrades: Record<BaseUpgradeKey, number>;
  collection: Record<string, CreatureCollectionRecord>;
  claimedMilestones: string[];
  totalCasts: number;
  bestDepth: number;
  muted: boolean;
}

export interface PlayerStats {
  maxDepth: number;
  capacity: number;
  captureRadius: number;
  steerSpeed: number;
  ringBonusDepth: number;
  rareBoost: number;
  shinyMultiplier: number;
  cloudShield: boolean;
  boatBonusPct: number;
  companionBonusPct: number;
  totalBonusPct: number;
  rod: RodDef;
  boat: BoatDef;
  companion: CompanionDef | null;
  outfit: OutfitDef;
}

export interface CaughtItemSummary {
  def: CreatureDef;
  count: number;
  totalValue: number;
  bestCm: number;
  isCrown: boolean;
  hasShiny: boolean;
  isNew: boolean;
  isNewRecord: boolean;
}

export interface RunSummary {
  items: CaughtItemSummary[];
  totalCaught: number;
  maxDepthReached: number;
  baseEarned: number;
  boatBonus: number;
  companionBonus: number;
  totalBonusPct: number;
  totalEarned: number;
  newDiscoveries: number;
  ringsPassed: number;
  cloudHits: number;
}

export interface SpecialCheckState {
  weather: WeatherId;
  rod: RodId;
  ringsPassed: number;
  cloudHits: number;
  hasCompanion: boolean;
  maxDepthReached: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  stardust: number;
  depth: number;
  maxDepth: number;
  mapName: string;
  stratumName: string;
  weatherName: string;
  weatherIcon: string;
  caught: number;
  capacity: number;
  discoveredCount: number;
  totalCreatures: number;
  claimableMilestones: number;
  muted: boolean;
  showFirstHint: boolean;
}
