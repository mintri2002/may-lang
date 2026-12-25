import { PIXELS_PER_METER } from '../data/maps';
import type {
  ActiveCreature,
  BoatDef,
  CompanionDef,
  FloatingText,
  GamePhase,
  MapDef,
  OutfitDef,
  Particle,
  RodDef,
  WeatherId,
  WindFeature,
} from '../types';
import { drawAngler } from './drawAngler';
import { drawCreature, drawSparkle, hexToRgba } from './drawCreatures';

interface BgStar {
  x: number;
  y: number;
  r: number;
  twinkle: number;
  speed: number;
}

interface BgCloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  depthFactor: number;
  alpha: number;
}

export interface WorldRenderState {
  width: number;
  height: number;
  time: number;
  cameraY: number;
  surfaceY: number;
  phase: GamePhase;
  map: MapDef;
  weather: WeatherId;
  rod: RodDef;
  boat: BoatDef;
  companion: CompanionDef | null;
  outfit: OutfitDef;
  lureX: number;
  lureY: number;
  lureVx: number;
  captureRadius: number;
  cloudShield: boolean;
  creatures: ActiveCreature[];
  features: WindFeature[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  lureTrail: Array<{ x: number; y: number }>;
  stars: BgStar[];
  clouds: BgCloud[];
}

export function createStars(count = 80): BgStar[] {
  const list: BgStar[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.9,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 2.2,
    });
  }
  return list;
}

export function createClouds(count = 16): BgCloud[] {
  const list: BgCloud[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random(),
      y: Math.random(),
      scale: 0.65 + Math.random() * 1.25,
      speed: 0.004 + Math.random() * 0.012,
      depthFactor: 0.25 + (i % 3) * 0.2,
      alpha: 0.1 + (i % 3) * 0.06,
    });
  }
  return list;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

function sampleSkyColors(map: MapDef, depthMeters: number): { top: string; bottom: string } {
  const strata = map.strata;
  if (depthMeters <= 0) {
    return { top: strata[0].topColor, bottom: strata[0].bottomColor };
  }
  for (let i = 0; i < strata.length - 1; i++) {
    const cur = strata[i];
    const next = strata[i + 1];
    if (depthMeters >= cur.startDepth && depthMeters < next.startDepth) {
      const t = (depthMeters - cur.startDepth) / (next.startDepth - cur.startDepth);
      return {
        top: lerpColor(cur.topColor, next.topColor, t),
        bottom: lerpColor(cur.bottomColor, next.bottomColor, t),
      };
    }
  }
  const last = strata[strata.length - 1];
  return { top: last.topColor, bottom: last.bottomColor };
}

export function renderWorld(ctx: CanvasRenderingContext2D, state: WorldRenderState): void {
  const { width, height, time, cameraY, surfaceY, phase, map, weather, rod, boat, companion, outfit } =
    state;
  const centerDepth = Math.max(0, cameraY / PIXELS_PER_METER);

  // 1. Multi-stop smooth sky gradient from current map
  const topColors = sampleSkyColors(map, Math.max(0, centerDepth - 22));
  const botColors = sampleSkyColors(map, centerDepth + 38);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, topColors.top);
  skyGrad.addColorStop(0.55, topColors.bottom);
  skyGrad.addColorStop(1, botColors.bottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Twinkling starfield (always vivid on nebula_sea or full_moon/star_shower)
  const baseStarOpacity =
    map.id === 'nebula_sea'
      ? 0.72
      : weather === 'star_shower'
        ? 0.55
        : Math.max(0.18, Math.min(0.95, (centerDepth - 25) / 140));
  for (const s of state.stars) {
    const sx = s.x * width;
    const rawY = (((s.y * height - cameraY * (0.06 + s.r * 0.02)) % height) + height) % height;
    const twinkle = 0.52 + Math.sin(time * s.speed + s.twinkle) * 0.48;
    ctx.fillStyle = `rgba(255, 248, 232, ${baseStarOpacity * twinkle})`;
    ctx.beginPath();
    ctx.arc(sx, rawY, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Aurora ribbons in deep layers or nebula sea
  const auroraThreshold = map.id === 'nebula_sea' ? 40 : 210;
  const auroraAlpha = Math.max(0, Math.min(1, (centerDepth - auroraThreshold) / 100));
  if (auroraAlpha > 0.01) {
    drawAuroraRibbons(ctx, width, height, time, auroraAlpha, map.id);
  }

  // 4. Soft parallax clouds tinted to map
  const cloudTint = centerDepth < 110 ? map.cloudTintDay : map.cloudTintDeep;
  for (const c of state.clouds) {
    const cx = (((c.x + time * c.speed) % 1.4) - 0.2) * width;
    const cy =
      (((c.y * height * 1.4 - cameraY * c.depthFactor) % (height * 1.35)) + height * 1.35) %
        (height * 1.35) -
      height * 0.15;
    drawSoftCloud(ctx, cx, cy, 46 * c.scale, hexToRgba(cloudTint, c.alpha));
  }

  // 5. Distant sun / moon backdrop near surface
  const surfaceScreenY = surfaceY - cameraY;
  if (surfaceScreenY > -height * 0.6) {
    drawSurfaceBackdrop(ctx, width, surfaceScreenY, time, map, weather);
  }

  // 6. Camera-space world entities
  ctx.save();
  ctx.translate(0, -cameraY);

  drawDepthGuides(ctx, width, cameraY, height, surfaceY);

  // Wind features (Star Rings & Cloud Puffs)
  for (const f of state.features) {
    if (f.y < cameraY - 80 || f.y > cameraY + height + 80) continue;
    drawWindFeature(ctx, f, time);
  }

  // Uncaught creatures in viewport
  for (const cr of state.creatures) {
    if (cr.caught) continue;
    if (cr.y < cameraY - 90 || cr.y > cameraY + height + 90) continue;
    const bobY = Math.sin(time * 2.4 + cr.bobPhase) * cr.bobAmp;
    drawCreature(
      ctx,
      cr.def,
      cr.x,
      cr.y + bobY,
      cr.def.size,
      time + cr.bobPhase,
      cr.facing,
      1,
      false,
      cr.isShiny,
      cr.isSpecialSpawn,
    );
  }

  // Boat, angler, companion & cloud sea
  const boatBob = Math.sin(time * 1.65) * 4.5;
  const boatX = width * 0.5;
  const boatY = surfaceY - 12 + boatBob;
  const rodTip = {
    x: boatX + 54,
    y: boatY - 58 + Math.sin(time * 1.65 + 0.5) * 3,
  };

  if (surfaceScreenY > -190) {
    drawCloudSeaLayer(ctx, width, surfaceY + 8, time, 0.52, map.cloudTintDay);
    drawSkySkiff(ctx, boatX, boatY, time, boat, rod, companion, outfit);
    drawCloudSeaLayer(ctx, width, surfaceY + 26, time + 1.8, 0.8, map.cloudTintDay);
  }

  // Fishing line & lure
  const isFishing = phase === 'DESCENDING' || phase === 'TURNAROUND' || phase === 'ASCENDING';
  const lureX = isFishing ? state.lureX : boatX + 54 + Math.sin(time * 1.9) * 3;
  const lureY = isFishing ? state.lureY : boatY - 6 + Math.cos(time * 1.65) * 3;

  ctx.save();
  ctx.strokeStyle = rod.lineColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  const midX = (rodTip.x + lureX) * 0.5 - state.lureVx * 0.14;
  const midY = (rodTip.y + lureY) * 0.5 + (isFishing ? 18 : 12);
  ctx.quadraticCurveTo(midX, midY, lureX, lureY);
  ctx.stroke();
  ctx.restore();

  // Luminous trail behind moving lure
  if (isFishing && state.lureTrail.length > 1) {
    ctx.save();
    for (let i = 1; i < state.lureTrail.length; i++) {
      const p0 = state.lureTrail[i - 1];
      const p1 = state.lureTrail[i];
      const ratio = i / state.lureTrail.length;
      ctx.strokeStyle = hexToRgba(rod.lureColor, ratio * 0.48);
      ctx.lineWidth = ratio * 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Capture aura ring
  if (isFishing) {
    const auraStrength = phase === 'ASCENDING' ? 1 : phase === 'TURNAROUND' ? 0.9 : 0.28;
    const pulse = Math.sin(time * 4.2) * 3;
    const r = state.captureRadius + pulse;
    const grad = ctx.createRadialGradient(lureX, lureY, 4, lureX, lureY, r * 1.15);
    grad.addColorStop(0, hexToRgba(rod.lureColor, 0.28 * auraStrength));
    grad.addColorStop(0.7, hexToRgba(rod.lureColor, 0.08 * auraStrength));
    grad.addColorStop(1, hexToRgba(rod.lureColor, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lureX, lureY, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    if (phase === 'DESCENDING' && state.cloudShield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(lureX, lureY, 22 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (phase === 'ASCENDING' || phase === 'TURNAROUND') {
      ctx.save();
      ctx.strokeStyle = hexToRgba(rod.lureColor, 0.45 * auraStrength);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(lureX, lureY, r, time * 0.8, time * 0.8 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Caught creatures gently trailing around the lantern
  for (const cr of state.creatures) {
    if (!cr.caught) continue;
    const scale = 0.78 + Math.sin(cr.catchAnim * Math.PI) * 0.25;
    drawCreature(
      ctx,
      cr.def,
      cr.x,
      cr.y,
      cr.def.size * Math.min(scale, 0.98),
      time + cr.bobPhase,
      cr.facing,
      0.95,
      false,
      cr.isShiny,
      false,
    );
  }

  // Glowing Star-Lantern Lure
  drawLanternLure(ctx, lureX, lureY, time, isFishing ? 1 : 0.85, rod.lureColor);

  // Particles
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (p.glow) {
      drawSparkle(ctx, p.x, p.y, p.size, p.color);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating feedback texts
  for (const ft of state.floatingTexts) {
    const progress = 1 - ft.life / ft.maxLife;
    const alpha = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(14 * ft.scale)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(18, 22, 46, 0.72)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // 7. Screen-space ambient weather / biome overlay (rain, sakura petals, star shower)
  drawWeatherOverlay(ctx, width, height, time, map, weather);
}

function drawSurfaceBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  surfaceScreenY: number,
  time: number,
  map: MapDef,
  weather: WeatherId,
): void {
  const isFullMoon = weather === 'full_moon';
  const sunX = width * 0.5;
  const sunY = surfaceScreenY - 82;

  const haloColor =
    isFullMoon
      ? 'rgba(214, 232, 255, 0.65)'
      : map.id === 'sakura_isle'
        ? 'rgba(255, 224, 236, 0.78)'
        : map.id === 'rain_forest'
          ? 'rgba(202, 228, 245, 0.52)'
          : map.id === 'nebula_sea'
            ? 'rgba(195, 165, 255, 0.5)'
            : 'rgba(255, 232, 192, 0.75)';

  const halo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, width * 0.62);
  halo.addColorStop(0, haloColor);
  halo.addColorStop(0.38, hexToRgba(map.cloudTintDay, 0.28));
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, width * 0.62, 0, Math.PI * 2);
  ctx.fill();

  if (isFullMoon) {
    ctx.fillStyle = 'rgba(246, 250, 255, 0.94)';
    ctx.beginPath();
    ctx.arc(sunX, sunY - 12, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(182, 200, 232, 0.22)';
    ctx.beginPath();
    ctx.arc(sunX - 14, sunY - 18, 12, 0, Math.PI * 2);
    ctx.arc(sunX + 18, sunY - 4, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle =
      map.id === 'nebula_sea'
        ? 'rgba(220, 210, 255, 0.8)'
        : map.id === 'rain_forest'
          ? 'rgba(226, 240, 250, 0.55)'
          : 'rgba(255, 242, 224, 0.86)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft sakura silhouette hill behind boat on Đảo Anh Đào Bay
  if (map.id === 'sakura_isle') {
    ctx.fillStyle = 'rgba(255, 198, 220, 0.28)';
    ctx.beginPath();
    ctx.arc(width * 0.16, surfaceScreenY - 18, 56, Math.PI, 0, false);
    ctx.arc(width * 0.85, surfaceScreenY - 10, 48, Math.PI, 0, false);
    ctx.fill();
  }

  // Delicate crescent moon on non-full-moon skies
  if (!isFullMoon) {
    const moonX = width * 0.8;
    const moonY = surfaceScreenY - 188 + Math.sin(time * 0.7) * 3;
    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.fillStyle = 'rgba(255, 248, 228, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0.5, Math.PI * 2 - 0.5, false);
    ctx.quadraticCurveTo(0, 0, Math.cos(0.5) * 14, -Math.sin(0.5) * 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  map: MapDef,
  weather: WeatherId,
): void {
  // Gentle rain streaks in rain forest OR drizzle weather
  if (map.ambientParticle === 'rain' || weather === 'drizzle') {
    ctx.save();
    ctx.strokeStyle = 'rgba(218, 238, 255, 0.26)';
    ctx.lineWidth = 1.1;
    const count = weather === 'drizzle' ? 32 : 20;
    for (let i = 0; i < count; i++) {
      const seed = i * 97.13;
      const rx = ((seed * 13 + time * 55) % (width + 80)) - 40;
      const ry = ((seed * 29 + time * 360) % (height + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Drifting sakura petals in Đảo Anh Đào Bay
  if (map.ambientParticle === 'petals') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 206, 224, 0.65)';
    for (let i = 0; i < 16; i++) {
      const seed = i * 71.7;
      const px = ((seed * 19 + Math.sin(time * 0.9 + i) * 32 + time * 18) % (width + 40)) - 20;
      const py = ((seed * 23 + time * 32) % (height + 40)) - 20;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 1.4 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Diagonal shooting stars during Star Shower weather or Nebula Sea
  if (weather === 'star_shower' || map.id === 'nebula_sea') {
    const count = weather === 'star_shower' ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const cycle = (time * 0.38 + i * 0.33) % 1;
      if (cycle > 0.45) continue;
      const p = cycle / 0.45;
      const sx = width * (0.2 + i * 0.28) + p * width * 0.6;
      const sy = height * (0.06 + i * 0.16) + p * height * 0.32;
      const tailLen = 58;
      const grad = ctx.createLinearGradient(sx, sy, sx - tailLen, sy - tailLen * 0.55);
      grad.addColorStop(0, 'rgba(255, 248, 212, 0.85)');
      grad.addColorStop(1, 'rgba(255, 248, 212, 0)');
      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - tailLen, sy - tailLen * 0.55);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawAuroraRibbons(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  alpha: number,
  mapId: MapDef['id'],
): void {
  ctx.save();
  ctx.globalAlpha = alpha * 0.34;
  for (let i = 0; i < 3; i++) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    if (mapId === 'sakura_isle') {
      grad.addColorStop(0, 'rgba(255, 168, 210, 0)');
      grad.addColorStop(0.5, 'rgba(255, 178, 224, 0.55)');
      grad.addColorStop(1, 'rgba(175, 140, 255, 0)');
    } else if (i === 0) {
      grad.addColorStop(0, 'rgba(84, 245, 200, 0)');
      grad.addColorStop(0.5, 'rgba(84, 245, 200, 0.6)');
      grad.addColorStop(1, 'rgba(130, 160, 255, 0)');
    } else if (i === 1) {
      grad.addColorStop(0, 'rgba(165, 130, 255, 0)');
      grad.addColorStop(0.45, 'rgba(245, 130, 210, 0.5)');
      grad.addColorStop(1, 'rgba(90, 240, 210, 0)');
    } else {
      grad.addColorStop(0, 'rgba(90, 220, 255, 0)');
      grad.addColorStop(0.55, 'rgba(120, 255, 210, 0.45)');
      grad.addColorStop(1, 'rgba(90, 180, 255, 0)');
    }

    ctx.fillStyle = grad;
    const baseY = height * (0.2 + i * 0.28);
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= width; x += 24) {
      const wave =
        Math.sin(x * 0.011 + time * (0.65 + i * 0.2) + i * 1.9) * 34 +
        Math.cos(x * 0.02 + time * 0.4) * 14;
      ctx.lineTo(x, baseY + wave);
    }
    for (let x = width; x >= 0; x -= 24) {
      const wave =
        Math.sin(x * 0.011 + time * (0.65 + i * 0.2) + i * 1.9) * 34 +
        Math.cos(x * 0.02 + time * 0.4) * 14;
      ctx.lineTo(x, baseY + wave + 90);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSoftCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.arc(x - r * 0.36, y + r * 0.1, r * 0.32, 0, Math.PI * 2);
  ctx.arc(x + r * 0.38, y + r * 0.12, r * 0.3, 0, Math.PI * 2);
  ctx.ellipse(x, y + r * 0.18, r * 0.62, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloudSeaLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  time: number,
  opacity: number,
  tintHex: string,
): void {
  ctx.save();
  const count = 8;
  const grad = ctx.createLinearGradient(0, baseY - 26, 0, baseY + 62);
  grad.addColorStop(0, hexToRgba(tintHex, opacity));
  grad.addColorStop(0.55, hexToRgba(tintHex, opacity * 0.58));
  grad.addColorStop(1, hexToRgba(tintHex, 0));
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(-40, baseY + 70);
  for (let i = -1; i <= count + 1; i++) {
    const cx = (i / count) * width + Math.sin(time * 0.35 + i) * 14;
    const cy = baseY + Math.cos(time * 0.55 + i * 1.4) * 5;
    const puffR = 36 + (Math.abs(i * 17) % 24);
    ctx.arc(cx, cy, puffR, Math.PI, 0, false);
  }
  ctx.lineTo(width + 40, baseY + 70);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSkySkiff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  boat: BoatDef,
  rod: RodDef,
  companion: CompanionDef | null,
  outfit: OutfitDef,
): void {
  ctx.save();
  ctx.translate(x, y);
  const tilt = Math.sin(time * 1.2) * 0.025;
  ctx.rotate(tilt);

  // Special nebula ark aura
  if (boat.id === 'nebula_ark') {
    const arkGlow = ctx.createRadialGradient(0, 0, 14, 0, 0, 96);
    arkGlow.addColorStop(0, 'rgba(195, 155, 255, 0.35)');
    arkGlow.addColorStop(0.6, 'rgba(140, 255, 224, 0.14)');
    arkGlow.addColorStop(1, 'rgba(140, 255, 224, 0)');
    ctx.fillStyle = arkGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cloud sail on Tier 3+
  if (boat.id === 'cloud_sail') {
    ctx.strokeStyle = '#5c4b5c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.lineTo(-22, -74);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 248, 240, 0.88)';
    ctx.beginPath();
    ctx.moveTo(-22, -72);
    ctx.quadraticCurveTo(-58, -48 + Math.sin(time * 2) * 2, -48, -22);
    ctx.quadraticCurveTo(-28, -26, -22, -18);
    ctx.closePath();
    ctx.fill();
  }

  // Sakura arch & blossoms on Tier 4
  if (boat.id === 'sakura_barge') {
    ctx.strokeStyle = '#522c3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, -6);
    ctx.quadraticCurveTo(-56, -46, -18, -64);
    ctx.stroke();

    ctx.fillStyle = '#ffbfd6';
    const blossoms = [
      [-48, -42, 9],
      [-34, -56, 11],
      [-20, -64, 10],
      [-40, -28, 7],
    ];
    for (const [bx, by, br] of blossoms) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Floating crystal ring on Nebula Ark (Tier 5)
  if (boat.id === 'nebula_ark') {
    ctx.strokeStyle = 'rgba(140, 255, 224, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 6, 72, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawSparkle(ctx, -64, 6 + Math.sin(time * 3) * 4, 7, '#a8ffea');
    drawSparkle(ctx, 64, 4 - Math.sin(time * 3) * 4, 7, '#d0b0ff');
  }

  // Soft warm glow under lantern side
  const boatGlow = ctx.createRadialGradient(-34, -24, 6, -34, -24, 66);
  boatGlow.addColorStop(0, hexToRgba(boat.accentColor, 0.36));
  boatGlow.addColorStop(1, hexToRgba(boat.accentColor, 0));
  ctx.fillStyle = boatGlow;
  ctx.beginPath();
  ctx.arc(-34, -24, 66, 0, Math.PI * 2);
  ctx.fill();

  // Rear lantern pole + lantern(s)
  ctx.strokeStyle = '#3b2b3d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-36, -4);
  ctx.quadraticCurveTo(-44, -36, -30, -48);
  ctx.stroke();

  const lx = -30 + Math.sin(time * 2.1) * 2.5;
  const ly = -37;
  ctx.fillStyle = '#ffe5a3';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 6.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = boat.accentColor;
  ctx.beginPath();
  ctx.ellipse(lx, ly + 1, 4, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (boat.id === 'paper_lantern') {
    const flx = 46 + Math.sin(time * 2.3 + 1) * 2;
    ctx.strokeStyle = '#3b2b3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, -6);
    ctx.quadraticCurveTo(48, -22, 46, -28);
    ctx.stroke();
    ctx.fillStyle = '#ffd59a';
    ctx.beginPath();
    ctx.ellipse(flx, -22, 5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Boat hull
  ctx.fillStyle = boat.hullColor;
  ctx.beginPath();
  ctx.moveTo(-60, -10);
  ctx.quadraticCurveTo(-18, 22, 24, 18);
  ctx.quadraticCurveTo(52, 14, 60, -8);
  ctx.quadraticCurveTo(22, 2, -26, 0);
  ctx.quadraticCurveTo(-44, -2, -60, -10);
  ctx.closePath();
  ctx.fill();

  // Trim highlight
  ctx.strokeStyle = boat.trimColor;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-57, -8);
  ctx.quadraticCurveTo(-2, 4, 56, -7);
  ctx.stroke();

  // Cozy angler character wearing the equipped outfit
  drawAngler(ctx, 6, -2, time, outfit);

  // Equipped fishing rod arching out
  ctx.strokeStyle = rod.rodColor;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -18);
  ctx.quadraticCurveTo(36, -42, 54, -58);
  ctx.stroke();

  // Companion sitting on the boat
  if (companion) {
    drawCompanion(ctx, -18, -5, time, companion);
  }

  ctx.restore();
}

function drawCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  comp: CompanionDef,
): void {
  ctx.save();
  ctx.translate(x, y);

  if (comp.id === 'cloud_cat') {
    const tailWag = Math.sin(time * 2.8) * 5;
    ctx.strokeStyle = comp.color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(-18, -12, -14 + tailWag * 0.6, -22);
    ctx.stroke();

    ctx.fillStyle = comp.color;
    ctx.beginPath();
    ctx.ellipse(0, -6, 8.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1, -14, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(-5.5, -24.5);
    ctx.lineTo(0, -19.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -19.5);
    ctx.lineTo(7, -24.5);
    ctx.lineTo(6.5, -17.5);
    ctx.closePath();
    ctx.fill();
  } else if (comp.id === 'night_owl') {
    ctx.fillStyle = comp.color;
    ctx.beginPath();
    ctx.ellipse(0, -9, 7.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, -17);
    ctx.lineTo(-7, -23);
    ctx.lineTo(-1, -18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -17);
    ctx.lineTo(7, -23);
    ctx.lineTo(1, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = comp.accentColor;
    ctx.beginPath();
    ctx.arc(-2.6, -12, 2.2, 0, Math.PI * 2);
    ctx.arc(2.6, -12, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Star Fox
    const tailWag = Math.sin(time * 3.1) * 4;
    ctx.fillStyle = comp.accentColor;
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.quadraticCurveTo(-20, -12 + tailWag, -16, -24 + tailWag);
    ctx.quadraticCurveTo(-9, -16, -5, -6);
    ctx.fill();

    ctx.fillStyle = comp.color;
    ctx.beginPath();
    ctx.ellipse(0, -7, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1, -15, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -19);
    ctx.lineTo(-6, -27);
    ctx.lineTo(0, -20);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -20);
    ctx.lineTo(8, -27);
    ctx.lineTo(6.5, -18);
    ctx.closePath();
    ctx.fill();
  }

  // Soft blinking eyes
  const blink = Math.sin(time * 0.9) > 0.96;
  ctx.fillStyle = '#2d2038';
  if (blink) {
    ctx.fillRect(-2, -14.5, 2.5, 0.9);
    ctx.fillRect(2.5, -14.5, 2.5, 0.9);
  } else if (comp.id !== 'night_owl') {
    ctx.beginPath();
    ctx.arc(-1, -14.5, 1.0, 0, Math.PI * 2);
    ctx.arc(3.5, -14.5, 1.0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-2.6, -12, 1.0, 0, Math.PI * 2);
    ctx.arc(2.6, -12, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLanternLure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  intensity: number,
  lureColor: string,
): void {
  const pulse = 1 + Math.sin(time * 5) * 0.08;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 32 * pulse);
  glow.addColorStop(0, `rgba(255, 250, 224, ${0.95 * intensity})`);
  glow.addColorStop(0.38, hexToRgba(lureColor, 0.48 * intensity));
  glow.addColorStop(1, hexToRgba(lureColor, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 32 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = lureColor;
  ctx.beginPath();
  ctx.arc(x, y, 7.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fffdf0';
  ctx.beginPath();
  ctx.arc(x, y, 3.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawWindFeature(ctx: CanvasRenderingContext2D, f: WindFeature, time: number): void {
  if (f.kind === 'star_ring') {
    const scale = f.triggered ? 1 + f.triggerAnim * 1.1 : 1 + Math.sin(time * 3 + f.phase) * 0.08;
    const alpha = f.triggered ? Math.max(0, 1 - f.triggerAnim) : 0.9;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#ffe29c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, f.radius * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, f.radius * 0.72 * scale, time * 1.6, time * 1.6 + Math.PI * 1.4);
    ctx.stroke();

    drawSparkle(ctx, 0, 0, 8 * scale, '#fff6c9');
    ctx.restore();
  } else {
    const alpha = f.triggered ? Math.max(0, (1 - f.triggerAnim) * 0.6) : 0.62;
    const spread = f.triggered ? 1 + f.triggerAnim * 0.65 : 1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.globalAlpha = alpha;
    drawSoftCloud(ctx, 0, 0, f.radius * 1.45 * spread, 'rgba(182, 198, 232, 0.75)');
    drawSoftCloud(ctx, 0, -4, f.radius * 1.1 * spread, 'rgba(232, 238, 255, 0.48)');
    ctx.restore();
  }
}

function drawDepthGuides(
  ctx: CanvasRenderingContext2D,
  width: number,
  cameraY: number,
  height: number,
  surfaceY: number,
): void {
  const firstMeter = Math.max(50, Math.ceil((cameraY - surfaceY) / (PIXELS_PER_METER * 50)) * 50);
  const lastMeter = Math.ceil((cameraY + height - surfaceY) / (PIXELS_PER_METER * 50)) * 50;

  ctx.save();
  ctx.font = '600 10px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(255, 240, 224, 0.24)';
  ctx.strokeStyle = 'rgba(255, 240, 224, 0.08)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);

  for (let m = firstMeter; m <= lastMeter; m += 50) {
    const y = surfaceY + m * PIXELS_PER_METER;
    if (y < surfaceY + 40) continue;
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(width - 20, y);
    ctx.stroke();
    ctx.fillText(`${m}m`, 22, y - 5);
  }
  ctx.restore();
}
