import { SoundEngine } from '../audio/SoundEngine';
import { CREATURES, getCreaturesByMap } from '../data/creatures';
import {
  COLLECTION_MILESTONES,
  getBoatById,
  getCompanionById,
  getOutfitById,
  getRodById,
  isMapUnlocked,
} from '../data/gear';
import { getMapById, getStratumAtDepth, getWeatherById, PIXELS_PER_METER, WEATHERS } from '../data/maps';
import { createClouds, createStars, renderWorld } from '../render/drawWorld';
import type {
  ActiveCreature,
  BaseUpgradeKey,
  BoatId,
  CaughtItemSummary,
  CompanionId,
  CreatureDef,
  FloatingText,
  GamePhase,
  HudSnapshot,
  MapId,
  OutfitId,
  Particle,
  RodId,
  RunSummary,
  SaveData,
  StratumDef,
  WindFeature,
} from '../types';
import {
  checkSpecialCondition,
  getBaseUpgradeCost,
  getClaimableMilestones,
  getPlayerStats,
  persistSave,
} from './save';

export interface GameCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStratumEnter: (stratum: StratumDef) => void;
  onSpecialNotice: (def: CreatureDef) => void;
  onSummary: (summary: RunSummary) => void;
  onSaveChanged: () => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private save: SaveData;
  private sound: SoundEngine;
  private callbacks: GameCallbacks;

  private width = 390;
  private height = 780;
  private dpr = 1;
  private surfaceY = 250;

  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  private uidCounter = 1;

  private phase: GamePhase = 'IDLE';
  private cameraY = 0;
  private lureX = 195;
  private lureY = 250;
  private lureVx = 0;
  private pointerActive = false;
  private pointerTargetX = 195;
  private keysDown = new Set<string>();

  private targetMaxDepth = 95;
  private baseMaxDepth = 95;
  private peakDepthReached = 0;
  private turnaroundTimer = 0;
  private catchCombo = 0;
  private caughtCount = 0;
  private ringsPassed = 0;
  private cloudHits = 0;
  private lastStratumId = '';
  private showFirstHint = true;

  private creatures: ActiveCreature[] = [];
  private features: WindFeature[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private lureTrail: Array<{ x: number; y: number }> = [];
  private stars = createStars(84);
  private clouds = createClouds(16);

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    save: SaveData,
    sound: SoundEngine,
    callbacks: GameCallbacks,
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = ctx;
    this.save = save;
    this.sound = sound;
    this.callbacks = callbacks;
    this.showFirstHint = save.totalCasts === 0;

    const map = getMapById(save.currentMap);
    this.lastStratumId = map.strata[0].id;
    this.sound.setAudioMood(map.audioMood, save.currentWeather);

    this.handleResize();
    this.lureX = this.width * 0.5;
    this.pointerTargetX = this.lureX;
    this.lureY = this.surfaceY;

    this.bindEvents();
    this.emitHud();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  public startCast(): void {
    if (this.phase !== 'IDLE' && this.phase !== 'SUMMARY') return;
    this.sound.playCast();

    const map = getMapById(this.save.currentMap);
    const stats = getPlayerStats(this.save);
    this.baseMaxDepth = stats.maxDepth;
    this.targetMaxDepth = stats.maxDepth;
    this.peakDepthReached = 0;
    this.catchCombo = 0;
    this.caughtCount = 0;
    this.ringsPassed = 0;
    this.cloudHits = 0;
    this.turnaroundTimer = 0;
    this.lastStratumId = map.strata[0].id;
    this.showFirstHint = false;
    this.lureTrail = [];
    this.floatingTexts = [];

    this.lureX = this.width * 0.5 + 36;
    this.pointerTargetX = this.width * 0.5;
    this.lureY = this.surfaceY + 6;
    this.lureVx = 0;

    this.populateSkyColumn(this.baseMaxDepth + 110);
    this.phase = 'DESCENDING';
    this.emitHud();
  }

  public returnToIdle(): void {
    this.phase = 'IDLE';
    this.lureTrail = [];
    this.creatures = [];
    this.features = [];
    this.floatingTexts = [];
    this.cameraY = 0;
    this.sound.updateDepth(0);
    this.emitHud();
  }

  public toggleMute(): void {
    this.sound.unlock();
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    this.save.muted = next;
    persistSave(this.save);
    this.emitHud();
  }

  public cycleWeather(): void {
    if (this.phase !== 'IDLE') return;
    const idx = WEATHERS.findIndex((w) => w.id === this.save.currentWeather);
    const next = WEATHERS[(idx + 1) % WEATHERS.length];
    this.save.currentWeather = next.id;
    this.save.castsSinceWeatherShift = 0;
    persistSave(this.save);

    const map = getMapById(this.save.currentMap);
    this.sound.setAudioMood(map.audioMood, next.id);
    this.sound.playWeatherChime();
    this.spawnBurst(this.width * 0.5, this.surfaceY - 40, '#ffe8b0', 14, true);
    this.callbacks.onSaveChanged();
    this.emitHud();
  }

  public selectMap(mapId: MapId): boolean {
    if (!isMapUnlocked(this.save, mapId)) return false;
    this.save.currentMap = mapId;
    const map = getMapById(mapId);
    this.lastStratumId = map.strata[0].id;
    this.sound.setAudioMood(map.audioMood, this.save.currentWeather);
    this.sound.playWeatherChime();
    persistSave(this.save);
    this.spawnBurst(this.width * 0.5, this.surfaceY - 24, map.cloudTintDay, 16, true);
    this.callbacks.onSaveChanged();
    this.emitHud();
    return true;
  }

  public buyBaseUpgrade(key: BaseUpgradeKey): boolean {
    const currentLv = this.save.upgrades[key];
    const cost = getBaseUpgradeCost(key, currentLv);
    if (cost === null || this.save.stardust < cost) return false;

    this.save.stardust -= cost;
    this.save.upgrades[key] = currentLv + 1;
    persistSave(this.save);
    this.sound.playUpgrade();
    this.spawnBurst(this.width * 0.5, this.surfaceY - 26, '#ffd88f', 16, true);
    this.callbacks.onSaveChanged();
    this.emitHud();
    return true;
  }

  public buyOrEquipRod(rodId: RodId): boolean {
    const rod = getRodById(rodId);
    if (this.save.ownedRods.includes(rodId)) {
      this.save.equippedRod = rodId;
      this.sound.playWeatherChime();
    } else {
      if (this.save.stardust < rod.cost) return false;
      this.save.stardust -= rod.cost;
      this.save.ownedRods.push(rodId);
      this.save.equippedRod = rodId;
      this.sound.playUpgrade();
      this.spawnBurst(this.width * 0.5, this.surfaceY - 30, rod.lureColor, 18, true);
    }
    persistSave(this.save);
    this.callbacks.onSaveChanged();
    this.emitHud();
    return true;
  }

  public buyOrEquipBoat(boatId: BoatId): boolean {
    const boat = getBoatById(boatId);
    if (this.save.ownedBoats.includes(boatId)) {
      this.save.equippedBoat = boatId;
      this.sound.playWeatherChime();
    } else {
      if (this.save.stardust < boat.cost) return false;
      this.save.stardust -= boat.cost;
      this.save.ownedBoats.push(boatId);
      this.save.equippedBoat = boatId;
      this.sound.playUpgrade();
      this.spawnBurst(this.width * 0.5, this.surfaceY - 20, boat.accentColor, 22, true);
    }
    persistSave(this.save);
    this.callbacks.onSaveChanged();
    this.emitHud();
    return true;
  }

  public buyOrEquipCompanion(compId: Exclude<CompanionId, 'none'>): boolean {
    const comp = getCompanionById(compId);
    if (!comp) return false;
    if (this.save.ownedCompanions.includes(compId)) {
      this.save.equippedCompanion = this.save.equippedCompanion === compId ? 'none' : compId;
      this.sound.playWeatherChime();
    } else {
      if (this.save.stardust < comp.cost) return false;
      this.save.stardust -= comp.cost;
      this.save.ownedCompanions.push(compId);
      this.save.equippedCompanion = compId;
      this.sound.playUpgrade();
      this.spawnBurst(this.width * 0.5 - 18, this.surfaceY - 26, comp.accentColor, 18, true);
    }
    persistSave(this.save);
    this.callbacks.onSaveChanged();
    this.emitHud();
    return true;
  }

  public buyOrEquipOutfit(outfitId: OutfitId): boolean {
    const outfit = getOutfitById(outfitId);
    if (this.save.ownedOutfits.includes(outfitId)) {
      this.save.equippedOutfit = outfitId;
      this.sound.playWeatherChime();
    } else {
      if (this.save.stardust < outfit.cost) return false;
      this.save.stardust -= outfit.cost;
      this.save.ownedOutfits.push(outfitId);
      this.save.equippedOutfit = outfitId;
      this.sound.playUpgrade();
      this.spawnBurst(this.width * 0.5 + 6, this.surfaceY - 40, outfit.accentColor, 20, true);
    }
    persistSave(this.save);
    this.callbacks.onSaveChanged();
    this.emitHud();
    return true;
  }

  public claimMilestone(milestoneId: string): boolean {
    const milestone = COLLECTION_MILESTONES.find((m) => m.id === milestoneId);
    if (!milestone) return false;
    if (this.save.claimedMilestones.includes(milestoneId)) return false;
    if (Object.keys(this.save.collection).length < milestone.target) return false;

    this.save.claimedMilestones.push(milestoneId);
    this.save.stardust += milestone.reward;
    persistSave(this.save);
    this.sound.playUpgrade();
    this.spawnBurst(this.width * 0.5, this.surfaceY - 32, '#ffe394', 24, true);
    this.callbacks.onSaveChanged();
    this.emitHud();
    return true;
  }

  private bindEvents(): void {
    const parent = this.canvas.parentElement;
    if (parent && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(parent);
    }
    window.addEventListener('resize', this.handleResize);

    this.canvas.addEventListener('pointerdown', (e) => {
      this.sound.unlock();
      this.pointerActive = true;
      this.pointerTargetX = this.getLocalX(e.clientX);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pointerActive && e.pointerType === 'touch') return;
      if (this.phase === 'DESCENDING' || this.phase === 'ASCENDING' || this.phase === 'TURNAROUND') {
        this.pointerTargetX = this.getLocalX(e.clientX);
      }
    });

    const endPointer = () => {
      this.pointerActive = false;
    };
    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('pointerleave', endPointer);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keysDown.add(e.key);
    if (e.key === ' ' && (this.phase === 'IDLE' || this.phase === 'SUMMARY')) {
      e.preventDefault();
      this.startCast();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.key);
  };

  private getLocalX(clientX: number): number {
    const rect = this.canvas.getBoundingClientRect();
    return Math.max(24, Math.min(this.width - 24, clientX - rect.left));
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w <= 0 || h <= 0) return;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.surfaceY = Math.max(210, Math.min(290, h * 0.34));

    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  private rollSizeAndShiny(def: CreatureDef, shinyMultiplier: number): {
    cm: number;
    isCrown: boolean;
    isShiny: boolean;
  } {
    const roll = Math.random();
    const cm = Math.round(def.minCm + (def.maxCm - def.minCm) * Math.pow(roll, 0.92));
    const isCrown = cm >= def.minCm + (def.maxCm - def.minCm) * 0.88;
    const isShiny = Math.random() < 0.055 * shinyMultiplier;
    return { cm, isCrown, isShiny };
  }

  private populateSkyColumn(spanDepthMeters: number): void {
    this.creatures = [];
    this.features = [];
    const stats = getPlayerStats(this.save);
    const mapCreatures = getCreaturesByMap(this.save.currentMap).filter(
      (c) => c.rarity !== 'special',
    );

    const step = 5.1;
    for (let depth = 12; depth <= spanDepthMeters; depth += step + (Math.random() - 0.5) * 2.2) {
      const def = this.pickCreatureForDepth(mapCreatures, depth, stats.rareBoost);
      if (!def) continue;
      const margin = 36;
      const x = margin + Math.random() * Math.max(40, this.width - margin * 2);
      const y = this.surfaceY + depth * PIXELS_PER_METER;
      const facing = Math.random() > 0.5 ? 1 : -1;
      const speedJitter = 0.72 + Math.random() * 0.56;
      const rolled = this.rollSizeAndShiny(def, stats.shinyMultiplier);

      this.creatures.push({
        uid: this.uidCounter++,
        def,
        x,
        y,
        vx: facing * def.speed * speedJitter,
        bobPhase: Math.random() * Math.PI * 2,
        bobAmp: 4 + Math.random() * 5,
        facing,
        caught: false,
        orbitAngle: Math.random() * Math.PI * 2,
        orbitDist: 16 + Math.random() * 20,
        catchAnim: 0,
        cm: rolled.cm,
        isCrown: rolled.isCrown,
        isShiny: rolled.isShiny,
        isNew: false,
        isSpecialSpawn: false,
      });
    }

    // Star Rings (depth boost) & gentle Cloud Puffs
    for (let depth = 22; depth <= spanDepthMeters - 18; depth += 17 + Math.random() * 13) {
      const isRing = Math.random() < 0.62;
      const margin = 52;
      const x = margin + Math.random() * Math.max(40, this.width - margin * 2);
      const y = this.surfaceY + depth * PIXELS_PER_METER;
      this.features.push({
        uid: this.uidCounter++,
        kind: isRing ? 'star_ring' : 'cloud_puff',
        x,
        y,
        radius: isRing ? 24 : 26,
        triggered: false,
        triggerAnim: 0,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnEligibleSpecialCreatures(): void {
    const stats = getPlayerStats(this.save);
    const specials = getCreaturesByMap(this.save.currentMap).filter(
      (c) => c.rarity === 'special' && c.specialCondition,
    );

    const checkState = {
      weather: this.save.currentWeather,
      rod: this.save.equippedRod,
      ringsPassed: this.ringsPassed,
      cloudHits: this.cloudHits,
      hasCompanion: this.save.equippedCompanion !== 'none',
      maxDepthReached: Math.round(this.peakDepthReached),
    };

    let spawnedCount = 0;
    for (const def of specials) {
      if (!def.specialCondition) continue;
      if (!checkSpecialCondition(def.specialCondition, checkState)) continue;

      const offsetMeters = 20 + spawnedCount * 22 + Math.random() * 18;
      const targetDepth = Math.max(24, this.peakDepthReached - offsetMeters);
      const y = this.surfaceY + targetDepth * PIXELS_PER_METER;
      const x = this.width * (0.28 + Math.random() * 0.44);
      const rolled = this.rollSizeAndShiny(def, stats.shinyMultiplier * 1.4);

      this.creatures.push({
        uid: this.uidCounter++,
        def,
        x,
        y,
        vx: (Math.random() > 0.5 ? 1 : -1) * def.speed,
        bobPhase: Math.random() * Math.PI * 2,
        bobAmp: 6,
        facing: 1,
        caught: false,
        orbitAngle: 0,
        orbitDist: 22,
        catchAnim: 0,
        cm: rolled.cm,
        isCrown: rolled.isCrown,
        isShiny: rolled.isShiny,
        isNew: false,
        isSpecialSpawn: true,
      });

      this.sound.playSpecialAppear();
      this.callbacks.onSpecialNotice(def);
      spawnedCount++;
    }
  }

  private pickCreatureForDepth(
    pool: CreatureDef[],
    depth: number,
    rareBoost: number,
  ): CreatureDef | null {
    const candidates = pool.filter((c) => depth >= c.minDepth && depth <= c.maxDepth);
    if (candidates.length === 0) return null;

    let totalWeight = 0;
    const weights = candidates.map((c) => {
      const base = c.rarity === 'common' ? 1.0 : c.rarity === 'rare' ? 0.52 : 0.25;
      const w = c.rarity === 'common' ? base : base * (1 + rareBoost);
      totalWeight += w;
      return w;
    });

    let roll = Math.random() * totalWeight;
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return candidates[i];
    }
    return candidates[0];
  }

  private update(dt: number): void {
    this.time += dt;
    const stats = getPlayerStats(this.save);
    const isFishing =
      this.phase === 'DESCENDING' || this.phase === 'TURNAROUND' || this.phase === 'ASCENDING';

    if (isFishing) {
      const kbSpeed = 280 * stats.steerSpeed;
      if (this.keysDown.has('ArrowLeft') || this.keysDown.has('a') || this.keysDown.has('A')) {
        this.pointerTargetX = Math.max(24, this.pointerTargetX - kbSpeed * dt);
      }
      if (this.keysDown.has('ArrowRight') || this.keysDown.has('d') || this.keysDown.has('D')) {
        this.pointerTargetX = Math.min(this.width - 24, this.pointerTargetX + kbSpeed * dt);
      }
    }

    // Ambient idle floating motes
    if (this.phase === 'IDLE' && Math.random() < dt * 2.2) {
      const map = getMapById(this.save.currentMap);
      const moteColor =
        map.id === 'sakura_isle'
          ? '#ffd0e0'
          : map.id === 'rain_forest'
            ? '#b6e8ff'
            : map.id === 'nebula_sea'
              ? '#d4b8ff'
              : '#ffe8b0';
      this.particles.push({
        x: Math.random() * this.width,
        y: this.surfaceY - 120 + Math.random() * 200,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        size: 3 + Math.random() * 3,
        color: moteColor,
        life: 2.2,
        maxLife: 2.2,
        glow: true,
      });
    }

    if (this.phase === 'IDLE' || this.phase === 'SUMMARY') {
      this.cameraY += (0 - this.cameraY) * Math.min(1, dt * 4);
      this.sound.updateDepth(0);
    } else if (this.phase === 'DESCENDING') {
      this.steerLure(dt, stats.steerSpeed);
      const descentSpeed = 152;
      this.lureY += descentSpeed * dt;

      const curDepth = Math.max(0, (this.lureY - this.surfaceY) / PIXELS_PER_METER);
      this.peakDepthReached = Math.max(this.peakDepthReached, curDepth);
      this.checkStratumChange(curDepth);
      this.sound.updateDepth(curDepth);

      for (const f of this.features) {
        if (f.triggered) continue;
        const dist = Math.hypot(f.x - this.lureX, f.y - this.lureY);
        if (dist <= f.radius + 14) {
          f.triggered = true;
          if (f.kind === 'star_ring') {
            this.ringsPassed++;
            this.targetMaxDepth += stats.ringBonusDepth;
            this.sound.playStarRing();
            this.spawnBurst(f.x, f.y, '#ffe49e', 14, true);
            this.addFloatingText(f.x, f.y - 12, `+${stats.ringBonusDepth}m`, '#ffe49e', 1.1);
          } else if (stats.cloudShield) {
            this.sound.playCloudShield();
            this.spawnBurst(f.x, f.y, '#a8f0ff', 12, true);
            this.addFloatingText(f.x, f.y - 10, 'Khiên Mây', '#a8f0ff', 0.96);
          } else {
            this.cloudHits++;
            const minAllowed = Math.max(curDepth + 8, this.baseMaxDepth * 0.58);
            this.targetMaxDepth = Math.max(minAllowed, this.targetMaxDepth - 8);
            this.sound.playCloudPuff();
            this.spawnBurst(f.x, f.y, '#dfe8ff', 10, false);
            this.addFloatingText(f.x, f.y - 10, 'Gió cản nhẹ', '#d2dcff', 0.9);
          }
        }
      }

      if (curDepth >= this.targetMaxDepth) {
        this.phase = 'TURNAROUND';
        this.turnaroundTimer = 0.72;
        this.sound.playTurnaround();
        this.spawnBurst(this.lureX, this.lureY, stats.rod.lureColor, 18, true);
        this.spawnEligibleSpecialCreatures();
        this.emitHud();
      }
    } else if (this.phase === 'TURNAROUND') {
      this.turnaroundTimer -= dt;
      this.steerLure(dt, stats.steerSpeed * 0.7);
      if (this.turnaroundTimer <= 0) {
        this.phase = 'ASCENDING';
        this.emitHud();
      }
    } else if (this.phase === 'ASCENDING') {
      this.steerLure(dt, stats.steerSpeed * 1.14);
      const isFull = this.caughtCount >= stats.capacity;
      const ascentSpeed = isFull ? 202 : 134;
      this.lureY -= ascentSpeed * dt;

      const curDepth = Math.max(0, (this.lureY - this.surfaceY) / PIXELS_PER_METER);
      this.checkStratumChange(curDepth);
      this.sound.updateDepth(curDepth);

      if (!isFull) {
        for (const cr of this.creatures) {
          if (cr.caught) continue;
          const dist = Math.hypot(cr.x - this.lureX, cr.y - this.lureY);
          if (dist <= stats.captureRadius + cr.def.size * 0.62) {
            cr.caught = true;
            cr.catchAnim = 0;
            const firstTime = !this.save.collection[cr.def.id];
            cr.isNew = firstTime;
            this.caughtCount++;
            this.sound.playCatch(this.catchCombo, cr.def.rarity, cr.isShiny);
            if (firstTime || cr.isSpecialSpawn) {
              this.sound.playDiscovery();
            }
            this.catchCombo++;

            const earned = cr.isShiny ? Math.round(cr.def.value * 1.6) : cr.def.value;
            this.spawnBurst(
              cr.x,
              cr.y,
              cr.isShiny ? '#fff3a0' : cr.def.glowColor,
              cr.def.rarity === 'legendary' || cr.def.rarity === 'special' ? 24 : 13,
              true,
            );
            const prefix = firstTime ? 'MỚI · ' : cr.isShiny ? '✦ ' : cr.isCrown ? '👑 ' : '';
            this.addFloatingText(
              cr.x,
              cr.y - 16,
              `${prefix}+${earned}★`,
              cr.isShiny ? '#fff194' : firstTime ? '#ffe09e' : '#fff4d6',
              firstTime || cr.isShiny || cr.isSpecialSpawn ? 1.15 : 1,
            );
            this.emitHud();
            if (this.caughtCount >= stats.capacity) break;
          }
        }
      }

      if (this.lureY <= this.surfaceY) {
        this.lureY = this.surfaceY;
        this.finishCast();
      }
    }

    if (isFishing) {
      const targetCam = Math.max(
        0,
        this.lureY - this.height * (this.phase === 'ASCENDING' ? 0.42 : 0.58),
      );
      this.cameraY += (targetCam - this.cameraY) * Math.min(1, dt * 6.5);
      this.lureTrail.push({ x: this.lureX, y: this.lureY });
      if (this.lureTrail.length > 16) this.lureTrail.shift();
    }

    for (const f of this.features) {
      if (f.triggered && f.triggerAnim < 1) {
        f.triggerAnim = Math.min(1, f.triggerAnim + dt * 2.2);
      }
    }

    let caughtIdx = 0;
    for (const cr of this.creatures) {
      if (cr.caught) {
        cr.catchAnim = Math.min(1, cr.catchAnim + dt * 3);
        const angle = this.time * 1.9 + caughtIdx * 0.95;
        const dist = 16 + (caughtIdx % 3) * 11;
        const targetX = this.lureX + Math.cos(angle) * dist;
        const targetY = this.lureY + 26 + caughtIdx * 7 + Math.sin(angle * 1.4) * 5;
        cr.x += (targetX - cr.x) * Math.min(1, dt * 8);
        cr.y += (targetY - cr.y) * Math.min(1, dt * 8);
        cr.facing = targetX >= cr.x ? 1 : -1;
        caughtIdx++;
      } else {
        cr.x += cr.vx * dt;
        const pad = 28;
        if (cr.x < pad) {
          cr.x = pad;
          cr.vx = Math.abs(cr.vx);
          cr.facing = 1;
        } else if (cr.x > this.width - pad) {
          cr.x = this.width - pad;
          cr.vx = -Math.abs(cr.vx);
          cr.facing = -1;
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }

    if (isFishing) this.emitHud();
  }

  private steerLure(dt: number, steerSpeed: number): void {
    const diff = this.pointerTargetX - this.lureX;
    const desiredVx = diff * 7.4 * steerSpeed;
    this.lureVx += (desiredVx - this.lureVx) * Math.min(1, dt * 11);
    this.lureX += this.lureVx * dt;
    this.lureX = Math.max(22, Math.min(this.width - 22, this.lureX));
  }

  private checkStratumChange(depthMeters: number): void {
    const map = getMapById(this.save.currentMap);
    const stratum = getStratumAtDepth(map, depthMeters);
    if (stratum.id !== this.lastStratumId) {
      this.lastStratumId = stratum.id;
      if (this.phase === 'DESCENDING' && stratum.startDepth > 0) {
        this.callbacks.onStratumEnter(stratum);
      }
    }
  }

  private finishCast(): void {
    const stats = getPlayerStats(this.save);
    const caughtList = this.creatures.filter((c) => c.caught);
    const grouped = new Map<string, CaughtItemSummary>();

    let baseEarned = 0;
    let newDiscoveries = 0;
    const seenNewThisRun = new Set<string>();

    for (const c of caughtList) {
      const prev = this.save.collection[c.def.id];
      const isFirstDiscovery = !prev && !seenNewThisRun.has(c.def.id);
      if (isFirstDiscovery) {
        seenNewThisRun.add(c.def.id);
        newDiscoveries++;
      }

      const prevBestCm = prev?.bestCm ?? 0;
      const isNewRecord = !isFirstDiscovery && c.cm > prevBestCm;

      this.save.collection[c.def.id] = {
        count: (prev?.count ?? 0) + 1,
        bestCm: Math.max(prevBestCm, c.cm),
        hasCrown: Boolean(prev?.hasCrown) || c.isCrown,
        hasShiny: Boolean(prev?.hasShiny) || c.isShiny,
      };

      const itemValue = c.isShiny ? Math.round(c.def.value * 1.6) : c.def.value;
      baseEarned += itemValue;

      const existing = grouped.get(c.def.id);
      if (existing) {
        existing.count++;
        existing.totalValue += itemValue;
        existing.bestCm = Math.max(existing.bestCm, c.cm);
        existing.isCrown = existing.isCrown || c.isCrown;
        existing.hasShiny = existing.hasShiny || c.isShiny;
        existing.isNewRecord = existing.isNewRecord || isNewRecord;
      } else {
        grouped.set(c.def.id, {
          def: c.def,
          count: 1,
          totalValue: itemValue,
          bestCm: c.cm,
          isCrown: c.isCrown,
          hasShiny: c.isShiny,
          isNew: isFirstDiscovery,
          isNewRecord,
        });
      }
    }

    const boatBonus = Math.round(baseEarned * (stats.boatBonusPct / 100));
    const companionBonus = Math.round(baseEarned * (stats.companionBonusPct / 100));
    const totalEarned = baseEarned + boatBonus + companionBonus;
    const roundedDepth = Math.round(this.peakDepthReached);

    this.save.stardust += totalEarned;
    this.save.totalCasts += 1;
    this.save.bestDepth = Math.max(this.save.bestDepth, roundedDepth);

    // Gentle weather shift every 4 casts so the sky stays alive
    this.save.castsSinceWeatherShift += 1;
    if (this.save.castsSinceWeatherShift >= 4) {
      this.save.castsSinceWeatherShift = 0;
      const others = WEATHERS.filter((w) => w.id !== this.save.currentWeather);
      this.save.currentWeather = others[Math.floor(Math.random() * others.length)].id;
      const map = getMapById(this.save.currentMap);
      this.sound.setAudioMood(map.audioMood, this.save.currentWeather);
    }

    persistSave(this.save);
    this.sound.playSummary();
    this.spawnBurst(this.width * 0.5, this.surfaceY - 24, '#ffe19e', 24, true);

    this.phase = 'SUMMARY';
    this.lureTrail = [];
    this.creatures = [];
    this.features = [];

    const items = Array.from(grouped.values()).sort((a, b) => b.totalValue - a.totalValue);
    this.callbacks.onSummary({
      items,
      totalCaught: caughtList.length,
      maxDepthReached: roundedDepth,
      baseEarned,
      boatBonus,
      companionBonus,
      totalBonusPct: stats.totalBonusPct,
      totalEarned,
      newDiscoveries,
      ringsPassed: this.ringsPassed,
      cloudHits: this.cloudHits,
    });
    this.callbacks.onSaveChanged();
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, color: string, count: number, glow: boolean): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 28 + Math.random() * 88;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: glow ? 4 + Math.random() * 5 : 4 + Math.random() * 6,
        color,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1,
        glow,
      });
    }
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
  ): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -36,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale,
    });
  }

  private emitHud(): void {
    const map = getMapById(this.save.currentMap);
    const weather = getWeatherById(this.save.currentWeather);
    const stats = getPlayerStats(this.save);
    const depth =
      this.phase === 'IDLE' || this.phase === 'SUMMARY'
        ? 0
        : Math.max(0, Math.round((this.lureY - this.surfaceY) / PIXELS_PER_METER));
    const stratum = getStratumAtDepth(map, depth);

    this.callbacks.onHudUpdate({
      phase: this.phase,
      stardust: this.save.stardust,
      depth,
      maxDepth: Math.round(this.targetMaxDepth),
      mapName: map.name,
      stratumName: stratum.shortName,
      weatherName: weather.name,
      weatherIcon: weather.icon,
      caught: this.caughtCount,
      capacity: stats.capacity,
      discoveredCount: Object.keys(this.save.collection).length,
      totalCreatures: CREATURES.length,
      claimableMilestones: getClaimableMilestones(this.save).length,
      muted: this.sound.isMuted(),
      showFirstHint: this.showFirstHint,
    });
  }

  private render(): void {
    const map = getMapById(this.save.currentMap);
    const stats = getPlayerStats(this.save);
    renderWorld(this.ctx, {
      width: this.width,
      height: this.height,
      time: this.time,
      cameraY: this.cameraY,
      surfaceY: this.surfaceY,
      phase: this.phase,
      map,
      weather: this.save.currentWeather,
      rod: stats.rod,
      boat: stats.boat,
      companion: stats.companion,
      outfit: stats.outfit,
      lureX: this.lureX,
      lureY: this.lureY,
      lureVx: this.lureVx,
      captureRadius: stats.captureRadius,
      cloudShield: stats.cloudShield,
      creatures: this.creatures,
      features: this.features,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      lureTrail: this.lureTrail,
      stars: this.stars,
      clouds: this.clouds,
    });
  }
}
