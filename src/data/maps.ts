import type { MapDef, MapId, StratumDef, WeatherDef, WeatherId } from '../types';

export const PIXELS_PER_METER = 18;

export const WEATHERS: WeatherDef[] = [
  {
    id: 'clear',
    name: 'Quang Đãng',
    icon: '☀',
    desc: 'Gió êm và bầu trời trong vắt',
  },
  {
    id: 'drizzle',
    name: 'Mưa Bụi',
    icon: '🌧',
    desc: 'Mưa mảnh dịu êm, gọi các loài ưa sương ẩm',
  },
  {
    id: 'full_moon',
    name: 'Trăng Rằm',
    icon: '🌕',
    desc: 'Ánh trăng tròn soi sáng những tầng mây sâu',
  },
  {
    id: 'star_shower',
    name: 'Bão Sao',
    icon: '☄',
    desc: 'Sao băng lướt ngang, đánh thức sinh vật vũ trụ',
  },
];

export const MAPS: MapDef[] = [
  {
    id: 'sunset_bay',
    name: 'Vịnh Hoàng Hôn',
    shortName: 'Hoàng Hôn',
    subtitle: 'Biển mây nhuộm cam chiều êm ả, nơi khởi đầu hành trình.',
    requiredBoatId: 'crescent',
    ambientParticle: 'motes',
    cloudTintDay: '#fff0e6',
    cloudTintDeep: '#7c8bc8',
    audioMood: 'warm',
    previewGradient: 'linear-gradient(155deg, #f2b296 0%, #c27b9b 42%, #3b4678 78%, #131c3a 100%)',
    strata: [
      {
        id: 'sunset',
        name: 'Tầng Hoàng Hôn',
        shortName: 'Hoàng Hôn',
        subtitle: 'Nắng cuối ngày nhuộm hồng từng áng mây',
        startDepth: 0,
        topColor: '#f2b296',
        bottomColor: '#676496',
      },
      {
        id: 'twilight',
        name: 'Tầng Chạng Vạng',
        shortName: 'Chạng Vạng',
        subtitle: 'Sương mù xanh thẫm bắt đầu phát sáng',
        startDepth: 80,
        topColor: '#3b4678',
        bottomColor: '#213259',
      },
      {
        id: 'milky_way',
        name: 'Tầng Ngân Hà',
        shortName: 'Ngân Hà',
        subtitle: 'Đàn sao trôi chậm như những ngọn đèn giấy',
        startDepth: 180,
        topColor: '#131c3a',
        bottomColor: '#231a45',
      },
      {
        id: 'aurora',
        name: 'Tầng Cực Quang',
        shortName: 'Cực Quang',
        subtitle: 'Dải lụa ngọc bích vờn quanh bầu trời sâu thẳm',
        startDepth: 290,
        topColor: '#080d20',
        bottomColor: '#0c1d2e',
      },
    ],
  },
  {
    id: 'rain_forest',
    name: 'Rừng Mây Mưa',
    shortName: 'Mây Mưa',
    subtitle: 'Sương bạc giăng kín tầng lá mây, nơi trú ngụ của sinh vật lưu ly.',
    requiredBoatId: 'paper_lantern',
    ambientParticle: 'rain',
    cloudTintDay: '#dbe8f5',
    cloudTintDeep: '#56789c',
    audioMood: 'rain',
    previewGradient: 'linear-gradient(155deg, #8da8bf 0%, #4b6c88 40%, #2d586e 76%, #0c1c30 100%)',
    strata: [
      {
        id: 'silver_mist',
        name: 'Mây Mưa Bạc',
        shortName: 'Mưa Bạc',
        subtitle: 'Mưa bụi lất phất gội rửa những áng mây dày',
        startDepth: 0,
        topColor: '#8da8bf',
        bottomColor: '#4b6c88',
      },
      {
        id: 'jade_canopy',
        name: 'Rừng Sương Ngọc',
        shortName: 'Sương Ngọc',
        subtitle: 'Màn sương xanh thẳm tỏa mùi cỏ ướt',
        startDepth: 80,
        topColor: '#2d586e',
        bottomColor: '#1d3d56',
      },
      {
        id: 'soft_thunder',
        name: 'Vòm Sấm Dịu',
        shortName: 'Sấm Dịu',
        subtitle: 'Tiếng sấm xa vọng lại như nhịp trống ru ngủ',
        startDepth: 180,
        topColor: '#1a2b4c',
        bottomColor: '#172042',
      },
      {
        id: 'crystal_cave',
        name: 'Hang Thủy Tinh',
        shortName: 'Thủy Tinh',
        subtitle: 'Từng giọt mưa hóa thành pha lê phát quang',
        startDepth: 290,
        topColor: '#0c1c30',
        bottomColor: '#113647',
      },
    ],
  },
  {
    id: 'sakura_isle',
    name: 'Đảo Anh Đào Bay',
    shortName: 'Anh Đào',
    subtitle: 'Cánh hoa hồng phấn bay khắp trời, đưa lối tới hồ đèn trời tĩnh lặng.',
    requiredBoatId: 'cloud_sail',
    ambientParticle: 'petals',
    cloudTintDay: '#ffe8ef',
    cloudTintDeep: '#8c69a8',
    audioMood: 'sakura',
    previewGradient: 'linear-gradient(155deg, #f7c5d2 0%, #c98db6 42%, #765c9c 76%, #15122b 100%)',
    strata: [
      {
        id: 'blossom_dawn',
        name: 'Bình Minh Hoa',
        shortName: 'Bình Minh',
        subtitle: 'Cánh anh đào trôi nhẹ trên biển mây hồng phấn',
        startDepth: 0,
        topColor: '#f7c5d2',
        bottomColor: '#c98db6',
      },
      {
        id: 'wisteria_garden',
        name: 'Vườn Tử Đằng',
        shortName: 'Tử Đằng',
        subtitle: 'Ánh tím mềm mại vắt ngang từng tầng gió',
        startDepth: 80,
        topColor: '#765c9c',
        bottomColor: '#453c73',
      },
      {
        id: 'sky_lantern_night',
        name: 'Đêm Đèn Trời',
        shortName: 'Đèn Trời',
        subtitle: 'Hàng trăm chiếc đèn ấm trôi về phương xa',
        startDepth: 180,
        topColor: '#29214a',
        bottomColor: '#1c1b3b',
      },
      {
        id: 'moon_petal_vale',
        name: 'Nguyệt Hoa Cốc',
        shortName: 'Nguyệt Hoa',
        subtitle: 'Nơi hoa nở dưới ánh trăng mà chẳng bao giờ tàn',
        startDepth: 290,
        topColor: '#15122b',
        bottomColor: '#2b1a3d',
      },
    ],
  },
  {
    id: 'nebula_sea',
    name: 'Biển Tinh Vân',
    shortName: 'Tinh Vân',
    subtitle: 'Vùng trời không trọng lực dệt từ bụi sao, trăng khuyết và cực quang.',
    requiredBoatId: 'sakura_barge',
    ambientParticle: 'stardust',
    cloudTintDay: '#c5b8f5',
    cloudTintDeep: '#495a9e',
    audioMood: 'cosmic',
    previewGradient: 'linear-gradient(155deg, #4a3a7a 0%, #232057 40%, #261342 74%, #070a1c 100%)',
    strata: [
      {
        id: 'nebula_shore',
        name: 'Bờ Tinh Vân',
        shortName: 'Bờ Sao',
        subtitle: 'Dải bụi tím bồng bềnh nơi rìa ngân hà',
        startDepth: 0,
        topColor: '#4a3a7a',
        bottomColor: '#232057',
      },
      {
        id: 'star_river',
        name: 'Dải Ngân Hà',
        shortName: 'Ngân Hà',
        subtitle: 'Dòng sông ánh sáng lấp lánh không tiếng động',
        startDepth: 80,
        topColor: '#1c1d4a',
        bottomColor: '#12163b',
      },
      {
        id: 'ruby_vortex',
        name: 'Xoáy Hồng Ngọc',
        shortName: 'Hồng Ngọc',
        subtitle: 'Vũ điệu của tinh vân hồng tím và sao băng',
        startDepth: 180,
        topColor: '#261342',
        bottomColor: '#0e1533',
      },
      {
        id: 'cosmic_abyss',
        name: 'Vực Vũ Trụ',
        shortName: 'Vũ Trụ',
        subtitle: 'Chiều sâu lặng lẽ nhất giữa muôn vàn chòm sao',
        startDepth: 290,
        topColor: '#070a1c',
        bottomColor: '#0c2238',
      },
    ],
  },
];

export function getMapById(id: MapId): MapDef {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

export function getWeatherById(id: WeatherId): WeatherDef {
  return WEATHERS.find((w) => w.id === id) ?? WEATHERS[0];
}

export function getStratumAtDepth(map: MapDef, depthMeters: number): StratumDef {
  let result = map.strata[0];
  for (let i = 0; i < map.strata.length; i++) {
    if (depthMeters >= map.strata[i].startDepth) {
      result = map.strata[i];
    }
  }
  return result;
}
