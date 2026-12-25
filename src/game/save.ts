import { getCreatureById } from '../data/creatures';
import {
  BASE_UPGRADES,
  BOATS,
  COLLECTION_MILESTONES,
  COMPANIONS,
  getBoatById,
  getCompanionById,
  getOutfitById,
  getRodById,
  GLIDE_STEER_SPEEDS,
  LANTERN_CAPACITIES,
  LANTERN_RADII,
  LINE_DEPTHS,
  OUTFITS,
  RING_BONUS_DEPTHS,
  RODS,
} from '../data/gear';
import { MAPS, WEATHERS } from '../data/maps';
import type {
  BaseUpgradeKey,
  BoatId,
  CompanionId,
  CreatureCollectionRecord,
  MapId,
  MilestoneDef,
  OutfitId,
  PlayerStats,
  RodId,
  SaveData,
  SpecialCheckState,
  SpecialCondition,
  WeatherId,
} from '../types';

const STORAGE_KEY_V2 = 'may_lang_save_v2';
const STORAGE_KEY_V1 = 'may_lang_save_v1';

interface LegacySaveV1 {
  stardust?: number;
  upgrades?: {
    line?: number;
    lantern?: number;
    glide?: number;
    cat?: number;
  };
  discovered?: Record<string, number>;
  totalCasts?: number;
  bestDepth?: number;
  muted?: boolean;
}

export function createDefaultSave(): SaveData {
  return {
    version: 2,
    stardust: 0,
    currentMap: 'sunset_bay',
    currentWeather: 'clear',
    castsSinceWeatherShift: 0,
    equippedRod: 'bamboo',
    ownedRods: ['bamboo'],
    equippedBoat: 'crescent',
    ownedBoats: ['crescent'],
    equippedCompanion: 'none',
    ownedCompanions: [],
    equippedOutfit: 'traveler',
    ownedOutfits: ['traveler'],
    upgrades: {
      line: 0,
      lantern: 0,
      glide: 0,
    },
    collection: {},
    claimedMilestones: [],
    totalCasts: 0,
    bestDepth: 0,
    muted: false,
  };
}

export function loadSave(): SaveData {
  const fallback = createDefaultSave();
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<SaveData>;
      return sanitizeSave(parsed);
    }

    // Smoothly migrate v1 progress if user already played the MVP on their phone
    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    if (rawV1) {
      const old = JSON.parse(rawV1) as LegacySaveV1;
      const migrated = createDefaultSave();
      migrated.stardust = Math.max(0, Math.floor(old.stardust ?? 0));
      migrated.upgrades.line = clampUpgradeLevel('line', old.upgrades?.line ?? 0);
      migrated.upgrades.lantern = clampUpgradeLevel('lantern', old.upgrades?.lantern ?? 0);
      migrated.upgrades.glide = clampUpgradeLevel('glide', old.upgrades?.glide ?? 0);
      if ((old.upgrades?.cat ?? 0) > 0) {
        migrated.ownedCompanions = ['cloud_cat'];
        migrated.equippedCompanion = 'cloud_cat';
      }
      if (old.discovered && typeof old.discovered === 'object') {
        for (const [id, count] of Object.entries(old.discovered)) {
          const def = getCreatureById(id);
          if (!def || typeof count !== 'number' || count <= 0) continue;
          migrated.collection[id] = {
            count: Math.floor(count),
            bestCm: Math.round((def.minCm + def.maxCm) * 0.52),
            hasCrown: false,
            hasShiny: false,
          };
        }
      }
      migrated.totalCasts = Math.max(0, Math.floor(old.totalCasts ?? 0));
      migrated.bestDepth = Math.max(0, Math.floor(old.bestDepth ?? 0));
      migrated.muted = Boolean(old.muted);
      persistSave(migrated);
      return migrated;
    }

    return fallback;
  } catch {
    return fallback;
  }
}

function sanitizeSave(parsed: Partial<SaveData>): SaveData {
  const base = createDefaultSave();
  const validMapIds = new Set<MapId>(MAPS.map((m) => m.id));
  const validWeatherIds = new Set<WeatherId>(WEATHERS.map((w) => w.id));
  const validRodIds = new Set<RodId>(RODS.map((r) => r.id));
  const validBoatIds = new Set<BoatId>(BOATS.map((b) => b.id));
  const validCompIds = new Set(COMPANIONS.map((c) => c.id));
  const validOutfitIds = new Set<OutfitId>(OUTFITS.map((o) => o.id));

  const ownedRods = Array.isArray(parsed.ownedRods)
    ? parsed.ownedRods.filter((id): id is RodId => validRodIds.has(id))
    : ['bamboo' as RodId];
  if (!ownedRods.includes('bamboo')) ownedRods.unshift('bamboo');

  const ownedBoats = Array.isArray(parsed.ownedBoats)
    ? parsed.ownedBoats.filter((id): id is BoatId => validBoatIds.has(id))
    : ['crescent' as BoatId];
  if (!ownedBoats.includes('crescent')) ownedBoats.unshift('crescent');

  const ownedCompanions = Array.isArray(parsed.ownedCompanions)
    ? parsed.ownedCompanions.filter(
        (id): id is Exclude<CompanionId, 'none'> => validCompIds.has(id),
      )
    : [];

  const ownedOutfits = Array.isArray(parsed.ownedOutfits)
    ? parsed.ownedOutfits.filter((id): id is OutfitId => validOutfitIds.has(id))
    : ['traveler' as OutfitId];
  if (!ownedOutfits.includes('traveler')) ownedOutfits.unshift('traveler');

  const equippedRod: RodId =
    parsed.equippedRod && ownedRods.includes(parsed.equippedRod)
      ? parsed.equippedRod
      : 'bamboo';
  const equippedBoat: BoatId =
    parsed.equippedBoat && ownedBoats.includes(parsed.equippedBoat)
      ? parsed.equippedBoat
      : 'crescent';
  const equippedCompanion: CompanionId =
    parsed.equippedCompanion &&
    parsed.equippedCompanion !== 'none' &&
    ownedCompanions.includes(parsed.equippedCompanion)
      ? parsed.equippedCompanion
      : 'none';

  const equippedOutfit: OutfitId =
    parsed.equippedOutfit && ownedOutfits.includes(parsed.equippedOutfit)
      ? parsed.equippedOutfit
      : 'traveler';

  const collection: Record<string, CreatureCollectionRecord> = {};
  if (parsed.collection && typeof parsed.collection === 'object') {
    for (const [id, rec] of Object.entries(parsed.collection)) {
      if (!rec || typeof rec !== 'object') continue;
      collection[id] = {
        count: Math.max(0, Math.floor(rec.count ?? 0)),
        bestCm: Math.max(0, Number(rec.bestCm ?? 0)),
        hasCrown: Boolean(rec.hasCrown),
        hasShiny: Boolean(rec.hasShiny),
      };
    }
  }

  return {
    version: 2,
    stardust:
      typeof parsed.stardust === 'number' && Number.isFinite(parsed.stardust)
        ? Math.max(0, Math.floor(parsed.stardust))
        : base.stardust,
    currentMap:
      parsed.currentMap && validMapIds.has(parsed.currentMap) ? parsed.currentMap : 'sunset_bay',
    currentWeather:
      parsed.currentWeather && validWeatherIds.has(parsed.currentWeather)
        ? parsed.currentWeather
        : 'clear',
    castsSinceWeatherShift: Math.max(0, Math.floor(parsed.castsSinceWeatherShift ?? 0)),
    equippedRod,
    ownedRods,
    equippedBoat,
    ownedBoats,
    equippedCompanion,
    ownedCompanions,
    equippedOutfit,
    ownedOutfits,
    upgrades: {
      line: clampUpgradeLevel('line', parsed.upgrades?.line ?? 0),
      lantern: clampUpgradeLevel('lantern', parsed.upgrades?.lantern ?? 0),
      glide: clampUpgradeLevel('glide', parsed.upgrades?.glide ?? 0),
    },
    collection,
    claimedMilestones: Array.isArray(parsed.claimedMilestones)
      ? parsed.claimedMilestones.filter((id): id is string => typeof id === 'string')
      : [],
    totalCasts:
      typeof parsed.totalCasts === 'number' ? Math.max(0, Math.floor(parsed.totalCasts)) : 0,
    bestDepth:
      typeof parsed.bestDepth === 'number' ? Math.max(0, Math.floor(parsed.bestDepth)) : 0,
    muted: Boolean(parsed.muted),
  };
}

export function persistSave(save: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(save));
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}

function clampUpgradeLevel(key: BaseUpgradeKey, value: number): number {
  const def = BASE_UPGRADES.find((u) => u.key === key);
  const maxLevel = def ? def.costs.length - 1 : 0;
  return Math.max(0, Math.min(maxLevel, Math.floor(value)));
}

export function getBaseUpgradeCost(key: BaseUpgradeKey, currentLevel: number): number | null {
  const def = BASE_UPGRADES.find((u) => u.key === key);
  if (!def) return null;
  const nextLevel = currentLevel + 1;
  if (nextLevel >= def.costs.length) return null;
  return def.costs[nextLevel];
}

export function getPlayerStats(save: SaveData): PlayerStats {
  const lineLv = clampUpgradeLevel('line', save.upgrades.line);
  const lanternLv = clampUpgradeLevel('lantern', save.upgrades.lantern);
  const glideLv = clampUpgradeLevel('glide', save.upgrades.glide);

  const rod = getRodById(save.equippedRod);
  const boat = getBoatById(save.equippedBoat);
  const companion = getCompanionById(save.equippedCompanion);
  const outfit = getOutfitById(save.equippedOutfit);

  const boatBonusPct = boat.bonusStardustPct;
  const companionBonusPct = companion?.bonusStardustPct ?? 0;

  return {
    maxDepth: LINE_DEPTHS[lineLv] + rod.bonusDepth,
    capacity: LANTERN_CAPACITIES[lanternLv] + rod.bonusCapacity + boat.bonusCapacity,
    captureRadius: LANTERN_RADII[lanternLv] + rod.bonusRadius,
    steerSpeed: GLIDE_STEER_SPEEDS[glideLv] + rod.bonusSteer,
    ringBonusDepth: RING_BONUS_DEPTHS[glideLv] + rod.bonusRingDepth,
    rareBoost: rod.rareBoost + (companion?.rareBoost ?? 0),
    shinyMultiplier: rod.shinyMultiplier * (1 + (companion?.shinyBoost ?? 0)),
    cloudShield: rod.cloudShield,
    boatBonusPct,
    companionBonusPct,
    totalBonusPct: boatBonusPct + companionBonusPct,
    rod,
    boat,
    companion,
    outfit,
  };
}

export function getClaimableMilestones(save: SaveData): MilestoneDef[] {
  const discoveredCount = Object.keys(save.collection).length;
  return COLLECTION_MILESTONES.filter(
    (m) => discoveredCount >= m.target && !save.claimedMilestones.includes(m.id),
  );
}

export function checkSpecialCondition(
  cond: SpecialCondition,
  state: SpecialCheckState,
): boolean {
  if (cond.weather && !cond.weather.includes(state.weather)) return false;
  if (cond.requiredRods && !cond.requiredRods.includes(state.rod)) return false;
  if (cond.minRingsPassed !== undefined && state.ringsPassed < cond.minRingsPassed) return false;
  if (cond.noCloudHits && state.cloudHits > 0) return false;
  if (cond.requireCompanion && !state.hasCompanion) return false;
  if (cond.minDepthReached !== undefined && state.maxDepthReached < cond.minDepthReached) {
    return false;
  }
  return true;
}
