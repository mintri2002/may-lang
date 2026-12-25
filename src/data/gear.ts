import type {
  BaseUpgradeDef,
  BoatDef,
  BoatId,
  CompanionDef,
  CompanionId,
  MapId,
  MilestoneDef,
  OutfitDef,
  OutfitId,
  RodDef,
  RodId,
  SaveData,
} from '../types';
import { getMapById } from './maps';

export const LINE_DEPTHS = [95, 140, 195, 255, 320, 390];
export const LANTERN_CAPACITIES = [5, 7, 9, 12, 15, 18];
export const LANTERN_RADII = [32, 37, 42, 47, 52, 58];
export const GLIDE_STEER_SPEEDS = [1.0, 1.15, 1.3, 1.48, 1.68];
export const RING_BONUS_DEPTHS = [10, 14, 18, 22, 26];

export const BASE_UPGRADES: BaseUpgradeDef[] = [
  {
    key: 'line',
    name: 'Dây Tơ Mây',
    desc: 'Thả đèn lồng xuống những tầng trời sâu hơn',
    costs: [0, 35, 90, 180, 320, 520],
    getStatLabel: (level) => `Độ sâu gốc: ${LINE_DEPTHS[level]}m`,
    getNextLabel: (level) => `${LINE_DEPTHS[level]}m → ${LINE_DEPTHS[level + 1]}m`,
  },
  {
    key: 'lantern',
    name: 'Đèn Lồng Sao',
    desc: 'Mở rộng vòng sáng và sức chứa sinh vật',
    costs: [0, 40, 100, 195, 340, 540],
    getStatLabel: (level) => `Chứa ${LANTERN_CAPACITIES[level]} · Vòng ${LANTERN_RADII[level]}px`,
    getNextLabel: (level) =>
      `${LANTERN_CAPACITIES[level]} → ${LANTERN_CAPACITIES[level + 1]} sinh vật`,
  },
  {
    key: 'glide',
    name: 'Gió Êm',
    desc: 'Lướt đèn mượt hơn và cộng thêm độ sâu qua Vòng Sao',
    costs: [0, 30, 80, 160, 290],
    getStatLabel: (level) => `Vòng Sao: +${RING_BONUS_DEPTHS[level]}m`,
    getNextLabel: (level) =>
      `+${RING_BONUS_DEPTHS[level]}m → +${RING_BONUS_DEPTHS[level + 1]}m · Lướt nhanh`,
  },
];

export const RODS: RodDef[] = [
  {
    id: 'bamboo',
    name: 'Cần Trúc Mây',
    cost: 0,
    perkText: 'Cân bằng, gọn nhẹ cho những chuyến thả câu đầu tiên',
    rodColor: '#4c3845',
    lineColor: 'rgba(255, 244, 224, 0.64)',
    lureColor: '#ffd584',
    bonusDepth: 0,
    bonusRadius: 0,
    bonusCapacity: 0,
    bonusSteer: 0,
    bonusRingDepth: 0,
    rareBoost: 0,
    shinyMultiplier: 1,
    cloudShield: false,
  },
  {
    id: 'silver_silk',
    name: 'Cần Tơ Bạc',
    cost: 120,
    perkText: '+35m độ sâu · +12% độ nhạy lái đèn lồng',
    rodColor: '#b7c7df',
    lineColor: 'rgba(215, 234, 255, 0.78)',
    lureColor: '#c9e4ff',
    bonusDepth: 35,
    bonusRadius: 2,
    bonusCapacity: 0,
    bonusSteer: 0.12,
    bonusRingDepth: 0,
    rareBoost: 0.08,
    shinyMultiplier: 1,
    cloudShield: false,
  },
  {
    id: 'warm_lantern',
    name: 'Cần Lồng Đèn Ấm',
    cost: 260,
    perkText: '+10px vòng sáng · +2 chứa · Gọi Hồn Đèn Trời',
    rodColor: '#d99a6c',
    lineColor: 'rgba(255, 222, 168, 0.8)',
    lureColor: '#ffb966',
    bonusDepth: 15,
    bonusRadius: 10,
    bonusCapacity: 2,
    bonusSteer: 0.08,
    bonusRingDepth: 2,
    rareBoost: 0.12,
    shinyMultiplier: 1.15,
    cloudShield: false,
  },
  {
    id: 'rain_crystal',
    name: 'Cần Lưu Ly Mưa',
    cost: 480,
    perkText: 'Khiên Mây Gió · +25% cá hiếm · Gọi Long Ngư Sấm Mây',
    rodColor: '#76d1e8',
    lineColor: 'rgba(154, 230, 250, 0.82)',
    lureColor: '#8ae8ff',
    bonusDepth: 25,
    bonusRadius: 6,
    bonusCapacity: 2,
    bonusSteer: 0.14,
    bonusRingDepth: 4,
    rareBoost: 0.25,
    shinyMultiplier: 1.25,
    cloudShield: true,
  },
  {
    id: 'sakura_bloom',
    name: 'Cần Hoa Anh Đào',
    cost: 780,
    perkText: '+10m Vòng Sao · +3 chứa · Gọi Cá Koi Hồn Hoa',
    rodColor: '#f5a6c2',
    lineColor: 'rgba(255, 206, 224, 0.82)',
    lureColor: '#ffbfd6',
    bonusDepth: 40,
    bonusRadius: 8,
    bonusCapacity: 3,
    bonusSteer: 0.18,
    bonusRingDepth: 10,
    rareBoost: 0.3,
    shinyMultiplier: 1.35,
    cloudShield: false,
  },
  {
    id: 'nebula_star',
    name: 'Cần Sao Ngân Hà',
    cost: 1350,
    perkText: '+70m sâu · +4 chứa · Khiên Mây · x2 Ánh Sao · Gọi Kình Ngư',
    rodColor: '#c39bff',
    lineColor: 'rgba(218, 198, 255, 0.88)',
    lureColor: '#a8ffea',
    bonusDepth: 70,
    bonusRadius: 12,
    bonusCapacity: 4,
    bonusSteer: 0.25,
    bonusRingDepth: 12,
    rareBoost: 0.4,
    shinyMultiplier: 2.0,
    cloudShield: true,
  },
];

export const BOATS: BoatDef[] = [
  {
    id: 'crescent',
    name: 'Thuyền Trăng Non',
    tier: 1,
    cost: 0,
    perkText: 'Chiếc thuyền gỗ nhỏ quen thuộc tại Vịnh Hoàng Hôn',
    unlocksMapId: 'sunset_bay',
    hullColor: '#2d233a',
    trimColor: 'rgba(255, 214, 158, 0.65)',
    accentColor: '#ffe09e',
    bonusStardustPct: 0,
    bonusCapacity: 0,
  },
  {
    id: 'paper_lantern',
    name: 'Thuyền Đèn Giấy',
    tier: 2,
    cost: 180,
    perkText: '+10% ★ · +1 chứa · Mở khóa Rừng Mây Mưa',
    unlocksMapId: 'rain_forest',
    hullColor: '#36324d',
    trimColor: 'rgba(255, 200, 148, 0.82)',
    accentColor: '#ffad70',
    bonusStardustPct: 10,
    bonusCapacity: 1,
  },
  {
    id: 'cloud_sail',
    name: 'Thuyền Buồm Mây',
    tier: 3,
    cost: 440,
    perkText: '+20% ★ · +2 chứa · Mở khóa Đảo Anh Đào Bay',
    unlocksMapId: 'sakura_isle',
    hullColor: '#32405c',
    trimColor: 'rgba(210, 232, 255, 0.85)',
    accentColor: '#fff6ee',
    bonusStardustPct: 20,
    bonusCapacity: 2,
  },
  {
    id: 'sakura_barge',
    name: 'Thuyền Hoa Anh Đào',
    tier: 4,
    cost: 880,
    perkText: '+35% ★ · +3 chứa · Mở khóa Biển Tinh Vân',
    unlocksMapId: 'nebula_sea',
    hullColor: '#4c2c48',
    trimColor: 'rgba(255, 198, 218, 0.88)',
    accentColor: '#ffb5cf',
    bonusStardustPct: 35,
    bonusCapacity: 3,
  },
  {
    id: 'nebula_ark',
    name: 'Phi Thuyền Tinh Vân',
    tier: 5,
    cost: 1600,
    perkText: '+50% ★ · +5 chứa · Hào quang tinh tú rực rỡ quanh thuyền',
    hullColor: '#1d264d',
    trimColor: 'rgba(140, 255, 224, 0.88)',
    accentColor: '#c39bff',
    bonusStardustPct: 50,
    bonusCapacity: 5,
  },
];

export const COMPANIONS: CompanionDef[] = [
  {
    id: 'cloud_cat',
    name: 'Mèo Mây',
    cost: 120,
    perkText: '+15% Bụi Sao mỗi chuyến câu',
    color: '#fff4ea',
    accentColor: '#ffd4d8',
    bonusStardustPct: 15,
    rareBoost: 0,
    shinyBoost: 0,
  },
  {
    id: 'night_owl',
    name: 'Cú Đêm',
    cost: 320,
    perkText: '+15% Bụi Sao · +25% tỉ lệ sinh vật Hiếm',
    color: '#c9b4d9',
    accentColor: '#ffe09e',
    bonusStardustPct: 15,
    rareBoost: 0.25,
    shinyBoost: 0.1,
  },
  {
    id: 'star_fox',
    name: 'Cáo Tinh Tú',
    cost: 680,
    perkText: '+25% Bụi Sao · +40% Hiếm & Ánh Sao',
    color: '#ffe0b5',
    accentColor: '#90f2e6',
    bonusStardustPct: 25,
    rareBoost: 0.4,
    shinyBoost: 0.4,
  },
];

export const OUTFITS: OutfitDef[] = [
  {
    id: 'traveler',
    name: 'Lữ Khách Nón Lá',
    desc: 'Áo choàng chàm ấm, khăn quàng cam đào và chiếc nón lá mộc mạc',
    cost: 0,
    cloakColor: '#3a496e',
    accentColor: '#f5a578',
    hatColor: '#e6c88a',
    hairColor: '#2f2336',
  },
  {
    id: 'raincoat',
    name: 'Bé Áo Mưa Mây',
    desc: 'Áo mưa vàng pastel có mũ trùm tai tròn cực đáng yêu',
    cost: 90,
    cloakColor: '#ffd978',
    accentColor: '#fff5cf',
    hatColor: '#ffcb57',
    hairColor: '#4e3535',
  },
  {
    id: 'sakura_kimono',
    name: 'Kimono Hoa Đào',
    desc: 'Áo kimono hồng phấn thắt obi san hô và trâm hoa anh đào',
    cost: 200,
    cloakColor: '#f7bfd2',
    accentColor: '#e86f8c',
    hatColor: '#ff96b8',
    hairColor: '#362338',
  },
  {
    id: 'star_witch',
    name: 'Phù Thủy Đèn Sao',
    desc: 'Mũ chóp tím đêm đính ngôi sao đung đưa và áo choàng sao',
    cost: 360,
    cloakColor: '#41326b',
    accentColor: '#ffd87a',
    hatColor: '#2d2152',
    hairColor: '#d9b5ff',
  },
  {
    id: 'sky_captain',
    name: 'Thuyền Trưởng Gió',
    desc: 'Áo khoác hải quân cổ cao, mũ thuyền trưởng viền vàng và khăn đỏ dài',
    cost: 560,
    cloakColor: '#243a61',
    accentColor: '#e66363',
    hatColor: '#f5f2eb',
    hairColor: '#382a30',
  },
  {
    id: 'nebula_spirit',
    name: 'Tinh Linh Ngân Hà',
    desc: 'Tóc bạc phát sáng bồng bềnh, vầng trăng khuyết sau đầu và áo choàng cực quang',
    cost: 880,
    cloakColor: '#6f5ca8',
    accentColor: '#8cffea',
    hatColor: '#fff0ad',
    hairColor: '#e6ecff',
  },
];

export const COLLECTION_MILESTONES: MilestoneDef[] = [
  { id: 'm4', target: 4, reward: 60, label: 'Người Mới Ngắm Mây' },
  { id: 'm8', target: 8, reward: 120, label: 'Bạn Của Gió' },
  { id: 'm14', target: 14, reward: 220, label: 'Lữ Khách Tầng Sương' },
  { id: 'm20', target: 20, reward: 360, label: 'Kẻ Sưu Tầm Ánh Sao' },
  { id: 'm26', target: 26, reward: 550, label: 'Người Giữ Sổ Tay Trời' },
  { id: 'm32', target: 32, reward: 900, label: 'Bậc Thầy Mây Lặng' },
];

export function getRodById(id: RodId): RodDef {
  return RODS.find((r) => r.id === id) ?? RODS[0];
}

export function getBoatById(id: BoatId): BoatDef {
  return BOATS.find((b) => b.id === id) ?? BOATS[0];
}

export function getCompanionById(id: CompanionId): CompanionDef | null {
  if (id === 'none') return null;
  return COMPANIONS.find((c) => c.id === id) ?? null;
}

export function getOutfitById(id: OutfitId): OutfitDef {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}

export function getHighestBoatTier(save: SaveData): number {
  let maxTier = 1;
  for (const id of save.ownedBoats) {
    const boat = getBoatById(id);
    if (boat.tier > maxTier) maxTier = boat.tier;
  }
  return maxTier;
}

export function isMapUnlocked(save: SaveData, mapId: MapId): boolean {
  const map = getMapById(mapId);
  const reqBoat = getBoatById(map.requiredBoatId);
  if (save.ownedBoats.includes(reqBoat.id as BoatId)) return true;
  return getHighestBoatTier(save) >= reqBoat.tier;
}
