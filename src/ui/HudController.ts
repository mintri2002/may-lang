import { CREATURES, getCreaturesByMap, getRarityLabel } from '../data/creatures';
import {
  BASE_UPGRADES,
  BOATS,
  COLLECTION_MILESTONES,
  COMPANIONS,
  getBoatById,
  isMapUnlocked,
  OUTFITS,
  RODS,
} from '../data/gear';
import { getMapById, MAPS } from '../data/maps';
import type { GameEngine } from '../game/GameEngine';
import { getBaseUpgradeCost, getClaimableMilestones } from '../game/save';
import { renderOutfitThumbnail } from '../render/drawAngler';
import { renderCreatureThumbnail } from '../render/drawCreatures';
import type {
  CreatureDef,
  HudSnapshot,
  MapId,
  RunSummary,
  SaveData,
  StratumDef,
} from '../types';

type WorkshopTab = 'upgrades' | 'rods' | 'boats' | 'outfits';
type JournalFilter = 'all' | MapId;

export class HudController {
  private save: SaveData;
  private engine: GameEngine;

  private stardustEl = document.getElementById('stardust-value')!;
  private depthPillEl = document.getElementById('depth-pill')!;
  private depthValueEl = document.getElementById('depth-value')!;
  private depthStratumEl = document.getElementById('depth-stratum')!;
  private btnWeather = document.getElementById('btn-weather') as HTMLButtonElement;
  private weatherIconEl = document.getElementById('weather-icon')!;
  private btnSound = document.getElementById('btn-sound')!;
  private iconSoundOn = document.getElementById('icon-sound-on')!;
  private iconSoundOff = document.getElementById('icon-sound-off')!;

  private stratumBanner = document.getElementById('stratum-banner')!;
  private stratumBannerTitle = document.getElementById('stratum-banner-title')!;
  private stratumBannerSub = document.getElementById('stratum-banner-sub')!;

  private idleTitle = document.getElementById('idle-title')!;
  private idleSubtitle = document.getElementById('idle-subtitle')!;
  private idleDock = document.getElementById('idle-dock')!;
  private mapPillLabel = document.getElementById('map-pill-label')!;
  private mapPillWeather = document.getElementById('map-pill-weather')!;
  private firstHint = document.getElementById('first-hint')!;
  private journalBadge = document.getElementById('journal-badge')!;
  private journalDot = document.getElementById('journal-dot')!;
  private activePill = document.getElementById('active-pill')!;
  private activePhaseText = document.getElementById('active-phase-text')!;
  private activeCatchCount = document.getElementById('active-catch-count')!;

  private backdrop = document.getElementById('sheet-backdrop')!;
  private summarySheet = document.getElementById('summary-sheet')!;
  private summaryDepth = document.getElementById('summary-depth')!;
  private summaryEarned = document.getElementById('summary-earned')!;
  private summaryBonusBar = document.getElementById('summary-bonus-bar')!;
  private summaryList = document.getElementById('summary-list')!;

  private workshopSheet = document.getElementById('workshop-sheet')!;
  private workshopContent = document.getElementById('workshop-content')!;
  private mapSheet = document.getElementById('map-sheet')!;
  private mapList = document.getElementById('map-list')!;

  private journalSheet = document.getElementById('journal-sheet')!;
  private journalSub = document.getElementById('journal-sub')!;
  private milestoneBar = document.getElementById('milestone-bar')!;
  private journalFilters = document.getElementById('journal-filters')!;
  private journalGrid = document.getElementById('journal-grid')!;
  private journalDetail = document.getElementById('journal-detail')!;

  private activeWorkshopTab: WorkshopTab = 'upgrades';
  private activeJournalFilter: JournalFilter = 'all';
  private selectedCreatureId: string | null = null;
  private bannerTimeout: number | null = null;

  private cache = {
    stardust: '',
    depth: '',
    stratum: '',
    mapName: '',
    weatherName: '',
    weatherIcon: '',
    phaseText: '',
    catchCount: '',
    badge: '',
    claimable: -1,
    muted: null as boolean | null,
    phase: '' as string,
    showHint: null as boolean | null,
  };

  constructor(save: SaveData, engine: GameEngine) {
    this.save = save;
    this.engine = engine;
    this.bindControls();
  }

  private bindControls(): void {
    document.getElementById('btn-cast')?.addEventListener('click', () => {
      this.closeAllSheets();
      this.engine.startCast();
    });

    document.getElementById('btn-workshop')?.addEventListener('click', () => {
      this.openWorkshopSheet(this.activeWorkshopTab);
    });

    document.getElementById('btn-map-pill')?.addEventListener('click', () => {
      this.openMapSheet();
    });

    document.getElementById('btn-journal')?.addEventListener('click', () => {
      this.openJournalSheet();
    });

    document.getElementById('btn-close-workshop')?.addEventListener('click', () => {
      this.closeAllSheets();
    });

    document.getElementById('btn-close-map')?.addEventListener('click', () => {
      this.closeAllSheets();
    });

    document.getElementById('btn-close-journal')?.addEventListener('click', () => {
      this.closeAllSheets();
    });

    document.getElementById('btn-summary-home')?.addEventListener('click', () => {
      this.closeAllSheets();
      this.engine.returnToIdle();
    });

    document.getElementById('btn-summary-again')?.addEventListener('click', () => {
      this.closeAllSheets();
      this.engine.startCast();
    });

    this.backdrop.addEventListener('click', () => {
      if (!this.summarySheet.classList.contains('hidden')) {
        this.closeAllSheets();
        this.engine.returnToIdle();
      } else {
        this.closeAllSheets();
      }
    });

    this.btnWeather.addEventListener('click', () => {
      this.engine.cycleWeather();
    });

    this.btnSound.addEventListener('click', () => {
      this.engine.toggleMute();
    });

    this.workshopSheet.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as WorkshopTab | undefined;
        if (!tab) return;
        this.activeWorkshopTab = tab;
        this.syncWorkshopTabs();
        this.renderWorkshop();
      });
    });
  }

  public updateHud(s: HudSnapshot): void {
    const dustText = s.stardust.toLocaleString('vi-VN');
    if (dustText !== this.cache.stardust) {
      this.stardustEl.textContent = dustText;
      this.cache.stardust = dustText;
    }

    const depthText = `${s.depth}m`;
    if (depthText !== this.cache.depth) {
      this.depthValueEl.textContent = depthText;
      this.cache.depth = depthText;
    }

    if (s.stratumName !== this.cache.stratum) {
      this.depthStratumEl.textContent = s.stratumName;
      this.cache.stratum = s.stratumName;
    }

    if (s.mapName !== this.cache.mapName || s.weatherName !== this.cache.weatherName) {
      this.mapPillLabel.textContent = s.mapName;
      this.mapPillWeather.textContent = s.weatherName;
      this.idleSubtitle.textContent = `${s.mapName} · ${s.weatherName}`;
      this.cache.mapName = s.mapName;
      this.cache.weatherName = s.weatherName;
    }

    if (s.weatherIcon !== this.cache.weatherIcon) {
      this.weatherIconEl.textContent = s.weatherIcon;
      this.cache.weatherIcon = s.weatherIcon;
    }

    const badgeText = `${s.discoveredCount}/${s.totalCreatures}`;
    if (badgeText !== this.cache.badge) {
      this.journalBadge.textContent = badgeText;
      this.cache.badge = badgeText;
    }

    if (s.claimableMilestones !== this.cache.claimable) {
      this.journalDot.classList.toggle('hidden', s.claimableMilestones <= 0);
      this.cache.claimable = s.claimableMilestones;
    }

    if (s.muted !== this.cache.muted) {
      this.iconSoundOn.classList.toggle('hidden', s.muted);
      this.iconSoundOff.classList.toggle('hidden', !s.muted);
      this.cache.muted = s.muted;
    }

    if (s.showFirstHint !== this.cache.showHint) {
      this.firstHint.classList.toggle('hidden', !s.showFirstHint);
      this.cache.showHint = s.showFirstHint;
    }

    const catchText = `${s.caught}/${s.capacity}`;
    if (catchText !== this.cache.catchCount) {
      this.activeCatchCount.textContent = catchText;
      this.cache.catchCount = catchText;
    }

    if (s.phase !== this.cache.phase) {
      const isIdle = s.phase === 'IDLE';
      const isFishing =
        s.phase === 'DESCENDING' || s.phase === 'TURNAROUND' || s.phase === 'ASCENDING';

      this.idleDock.classList.toggle('hidden', !isIdle);
      this.idleTitle.classList.toggle('faded', !isIdle);
      this.depthPillEl.classList.toggle('hidden', !isFishing);
      this.activePill.classList.toggle('hidden', !isFishing);
      this.btnWeather.disabled = !isIdle;
      this.cache.phase = s.phase;
    }

    let phaseLabel = '';
    if (s.phase === 'DESCENDING') phaseLabel = 'Đang thả xuống tầng mây...';
    else if (s.phase === 'TURNAROUND') phaseLabel = 'Chạm đáy gió · Chuẩn bị kéo';
    else if (s.phase === 'ASCENDING') {
      phaseLabel =
        s.caught >= s.capacity ? 'Đèn đã đầy · Đang về thuyền' : 'Rê đèn qua đàn sinh vật sáng';
    }
    if (phaseLabel && phaseLabel !== this.cache.phaseText) {
      this.activePhaseText.textContent = phaseLabel;
      this.cache.phaseText = phaseLabel;
    }
  }

  public showStratumBanner(stratum: StratumDef): void {
    this.showBanner(stratum.name, `${stratum.startDepth}m · ${stratum.subtitle}`, false);
  }

  public showSpecialNotice(def: CreatureDef): void {
    this.showBanner(
      `✦ ${def.name} đã xuất hiện!`,
      'Hãy chú ý ánh hào quang khi kéo đèn lồng lên',
      true,
    );
  }

  private showBanner(title: string, sub: string, isSpecial: boolean): void {
    this.stratumBannerTitle.textContent = title;
    this.stratumBannerSub.textContent = sub;
    this.stratumBanner.classList.toggle('special-toast', isSpecial);
    this.stratumBanner.classList.add('hidden');
    void this.stratumBanner.offsetWidth;
    this.stratumBanner.classList.remove('hidden');

    if (this.bannerTimeout !== null) window.clearTimeout(this.bannerTimeout);
    this.bannerTimeout = window.setTimeout(() => {
      this.stratumBanner.classList.add('hidden');
    }, 3600);
  }

  public showSummary(summary: RunSummary): void {
    this.closeAllSheets();
    this.summaryDepth.textContent = `Sâu ${summary.maxDepthReached}m · ${summary.totalCaught} sinh vật · ${summary.ringsPassed} Vòng Sao`;
    this.summaryEarned.textContent = `+${summary.totalEarned}`;

    const bonusParts: string[] = [];
    if (summary.boatBonus > 0) bonusParts.push(`Thuyền +${summary.boatBonus}★`);
    if (summary.companionBonus > 0) bonusParts.push(`Bạn đồng hành +${summary.companionBonus}★`);
    if (bonusParts.length > 0) {
      this.summaryBonusBar.textContent = `Thưởng cộng thêm: ${bonusParts.join(' · ')} (+${summary.totalBonusPct}%)`;
      this.summaryBonusBar.classList.remove('hidden');
    } else {
      this.summaryBonusBar.classList.add('hidden');
    }

    this.summaryList.innerHTML = '';
    if (summary.items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'summary-empty';
      empty.textContent = 'Chuyến này chỉ toàn gió mát. Thử rê đèn sát đàn sinh vật hơn nhé!';
      this.summaryList.appendChild(empty);
    } else {
      for (const item of summary.items) {
        const row = document.createElement('div');
        row.className = 'summary-row';

        const left = document.createElement('div');
        left.className = 'summary-row-left';

        const thumb = document.createElement('canvas');
        thumb.className = 'summary-thumb';
        thumb.width = 80;
        thumb.height = 80;
        renderCreatureThumbnail(thumb, item.def.id, true, item.hasShiny);

        const info = document.createElement('div');
        const nameEl = document.createElement('div');
        nameEl.className = 'summary-name';
        nameEl.textContent = item.def.name;
        if (item.isNew) {
          nameEl.appendChild(this.makeTag('new-tag', 'MỚI'));
        }
        if (item.hasShiny) {
          nameEl.appendChild(this.makeTag('shiny-tag', '✦ Ánh Sao'));
        }
        if (item.isCrown) {
          nameEl.appendChild(this.makeTag('crown-tag', '👑 Kỷ lục'));
        }

        const meta = document.createElement('div');
        meta.className = 'summary-meta';
        meta.textContent = `x${item.count} · Lớn nhất: ${item.bestCm}cm · ${getRarityLabel(item.def.rarity)}`;

        info.appendChild(nameEl);
        info.appendChild(meta);
        left.appendChild(thumb);
        left.appendChild(info);

        const val = document.createElement('div');
        val.className = 'summary-value';
        val.textContent = `+${item.totalValue} ★`;

        row.appendChild(left);
        row.appendChild(val);
        this.summaryList.appendChild(row);
      }
    }

    this.backdrop.classList.remove('hidden');
    this.summarySheet.classList.remove('hidden');
  }

  public refreshOpenSheets(): void {
    if (!this.workshopSheet.classList.contains('hidden')) this.renderWorkshop();
    if (!this.mapSheet.classList.contains('hidden')) this.renderMapSheet();
    if (!this.journalSheet.classList.contains('hidden')) this.renderJournal();
  }

  private makeTag(cls: string, text: string): HTMLSpanElement {
    const el = document.createElement('span');
    el.className = cls;
    el.textContent = text;
    return el;
  }

  private openWorkshopSheet(tab: WorkshopTab): void {
    this.closeAllSheets();
    this.activeWorkshopTab = tab;
    this.syncWorkshopTabs();
    this.renderWorkshop();
    this.backdrop.classList.remove('hidden');
    this.workshopSheet.classList.remove('hidden');
  }

  private syncWorkshopTabs(): void {
    this.workshopSheet.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeWorkshopTab);
    });
  }

  private renderWorkshop(): void {
    this.workshopContent.innerHTML = '';

    if (this.activeWorkshopTab === 'upgrades') {
      for (const def of BASE_UPGRADES) {
        const level = this.save.upgrades[def.key];
        const maxLevel = def.costs.length - 1;
        const isMaxed = level >= maxLevel;
        const cost = getBaseUpgradeCost(def.key, level);
        const canAfford = cost !== null && this.save.stardust >= cost;

        const card = document.createElement('div');
        card.className = 'upgrade-card';

        const info = document.createElement('div');
        info.className = 'upgrade-info';
        info.innerHTML = `
          <div class="upgrade-name">${def.name}</div>
          <div class="upgrade-desc">${def.desc}</div>
          <div class="upgrade-stat">${isMaxed ? def.getStatLabel(level) : def.getNextLabel(level)}</div>
        `;
        const pips = document.createElement('div');
        pips.className = 'pip-row';
        for (let i = 0; i < maxLevel; i++) {
          const pip = document.createElement('span');
          pip.className = i < level ? 'pip filled' : 'pip';
          pips.appendChild(pip);
        }
        info.appendChild(pips);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isMaxed ? 'upgrade-buy-btn equipped' : 'upgrade-buy-btn';
        btn.textContent = isMaxed ? 'Tối đa' : `★ ${cost}`;
        btn.disabled = isMaxed || !canAfford;
        btn.addEventListener('click', () => this.engine.buyBaseUpgrade(def.key));

        card.appendChild(info);
        card.appendChild(btn);
        this.workshopContent.appendChild(card);
      }
      return;
    }

    if (this.activeWorkshopTab === 'rods') {
      for (const rod of RODS) {
        const owned = this.save.ownedRods.includes(rod.id);
        const equipped = this.save.equippedRod === rod.id;
        const canAfford = this.save.stardust >= rod.cost;

        const card = document.createElement('div');
        card.className = equipped ? 'upgrade-card equipped' : 'upgrade-card';

        const swatch = document.createElement('div');
        swatch.className = 'swatch';
        swatch.style.background = `linear-gradient(135deg, ${rod.rodColor}, ${rod.lureColor})`;

        const info = document.createElement('div');
        info.className = 'upgrade-info';
        info.innerHTML = `
          <div class="upgrade-name">${rod.name}</div>
          <div class="upgrade-desc">${rod.perkText}</div>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        if (equipped) {
          btn.className = 'upgrade-buy-btn equipped';
          btn.textContent = 'Đang dùng';
          btn.disabled = true;
        } else if (owned) {
          btn.className = 'upgrade-buy-btn owned';
          btn.textContent = 'Trang bị';
        } else {
          btn.className = 'upgrade-buy-btn';
          btn.textContent = `★ ${rod.cost}`;
          btn.disabled = !canAfford;
        }
        btn.addEventListener('click', () => this.engine.buyOrEquipRod(rod.id));

        card.appendChild(swatch);
        card.appendChild(info);
        card.appendChild(btn);
        this.workshopContent.appendChild(card);
      }
      return;
    }

    if (this.activeWorkshopTab === 'outfits') {
      for (const outfit of OUTFITS) {
        const owned = this.save.ownedOutfits.includes(outfit.id);
        const equipped = this.save.equippedOutfit === outfit.id;
        const canAfford = this.save.stardust >= outfit.cost;

        const card = document.createElement('div');
        card.className = equipped ? 'upgrade-card equipped' : 'upgrade-card';

        const thumb = document.createElement('canvas');
        thumb.className = 'outfit-thumb';
        thumb.width = 96;
        thumb.height = 108;
        renderOutfitThumbnail(thumb, outfit.id);

        const info = document.createElement('div');
        info.className = 'upgrade-info';
        info.innerHTML = `
          <div class="upgrade-name">${outfit.name}</div>
          <div class="upgrade-desc">${outfit.desc}</div>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        if (equipped) {
          btn.className = 'upgrade-buy-btn equipped';
          btn.textContent = 'Đang mặc';
          btn.disabled = true;
        } else if (owned) {
          btn.className = 'upgrade-buy-btn owned';
          btn.textContent = 'Mặc ngay';
        } else {
          btn.className = 'upgrade-buy-btn';
          btn.textContent = `★ ${outfit.cost}`;
          btn.disabled = !canAfford;
        }
        btn.addEventListener('click', () => this.engine.buyOrEquipOutfit(outfit.id));

        card.appendChild(thumb);
        card.appendChild(info);
        card.appendChild(btn);
        this.workshopContent.appendChild(card);
      }
      return;
    }

    // Boats & Companions tab
    const boatLabel = document.createElement('div');
    boatLabel.className = 'section-label';
    boatLabel.textContent = 'Thuyền Mây (Mở khóa bản đồ)';
    this.workshopContent.appendChild(boatLabel);

    for (const boat of BOATS) {
      const owned = this.save.ownedBoats.includes(boat.id);
      const equipped = this.save.equippedBoat === boat.id;
      const canAfford = this.save.stardust >= boat.cost;

      const card = document.createElement('div');
      card.className = equipped ? 'upgrade-card equipped' : 'upgrade-card';

      const swatch = document.createElement('div');
      swatch.className = 'swatch';
      swatch.style.background = `linear-gradient(135deg, ${boat.hullColor}, ${boat.accentColor})`;

      const info = document.createElement('div');
      info.className = 'upgrade-info';
      info.innerHTML = `
        <div class="upgrade-name">${boat.name}</div>
        <div class="upgrade-desc">${boat.perkText}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (equipped) {
        btn.className = 'upgrade-buy-btn equipped';
        btn.textContent = 'Đang lái';
        btn.disabled = true;
      } else if (owned) {
        btn.className = 'upgrade-buy-btn owned';
        btn.textContent = 'Chọn';
      } else {
        btn.className = 'upgrade-buy-btn';
        btn.textContent = `★ ${boat.cost}`;
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => this.engine.buyOrEquipBoat(boat.id));

      card.appendChild(swatch);
      card.appendChild(info);
      card.appendChild(btn);
      this.workshopContent.appendChild(card);
    }

    const compLabel = document.createElement('div');
    compLabel.className = 'section-label';
    compLabel.textContent = 'Bạn Đồng Hành';
    this.workshopContent.appendChild(compLabel);

    for (const comp of COMPANIONS) {
      const owned = this.save.ownedCompanions.includes(comp.id);
      const equipped = this.save.equippedCompanion === comp.id;
      const canAfford = this.save.stardust >= comp.cost;

      const card = document.createElement('div');
      card.className = equipped ? 'upgrade-card equipped' : 'upgrade-card';

      const swatch = document.createElement('div');
      swatch.className = 'swatch';
      swatch.style.background = `linear-gradient(135deg, ${comp.color}, ${comp.accentColor})`;

      const info = document.createElement('div');
      info.className = 'upgrade-info';
      info.innerHTML = `
        <div class="upgrade-name">${comp.name}</div>
        <div class="upgrade-desc">${comp.perkText}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (equipped) {
        btn.className = 'upgrade-buy-btn equipped';
        btn.textContent = 'Đang đi cùng';
      } else if (owned) {
        btn.className = 'upgrade-buy-btn owned';
        btn.textContent = 'Mời lên';
      } else {
        btn.className = 'upgrade-buy-btn';
        btn.textContent = `★ ${comp.cost}`;
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => this.engine.buyOrEquipCompanion(comp.id));

      card.appendChild(swatch);
      card.appendChild(info);
      card.appendChild(btn);
      this.workshopContent.appendChild(card);
    }
  }

  private openMapSheet(): void {
    this.closeAllSheets();
    this.renderMapSheet();
    this.backdrop.classList.remove('hidden');
    this.mapSheet.classList.remove('hidden');
  }

  private renderMapSheet(): void {
    this.mapList.innerHTML = '';
    for (const map of MAPS) {
      const unlocked = isMapUnlocked(this.save, map.id);
      const isCurrent = this.save.currentMap === map.id;
      const reqBoat = getBoatById(map.requiredBoatId);
      const mapCreatures = getCreaturesByMap(map.id);
      const found = mapCreatures.filter((c) => Boolean(this.save.collection[c.id])).length;

      const card = document.createElement('div');
      card.className = 'map-card';
      card.style.background = map.previewGradient;

      const top = document.createElement('div');
      top.className = 'map-card-top';
      top.innerHTML = `
        <span class="map-card-name">${map.name}</span>
        <span class="map-count-pill">${found}/${mapCreatures.length} loài</span>
      `;

      const sub = document.createElement('div');
      sub.className = 'map-card-sub';
      sub.textContent = map.subtitle;

      const actions = document.createElement('div');
      actions.className = 'map-card-actions';

      const note = document.createElement('span');
      note.className = 'map-lock-note';
      note.textContent = unlocked
        ? isCurrent
          ? 'Đang neo đậu tại đây'
          : 'Đã sẵn sàng khởi hành'
        : `Cần ${reqBoat.name} (${reqBoat.cost}★)`;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (isCurrent) {
        btn.className = 'upgrade-buy-btn equipped';
        btn.textContent = 'Đang ở đây';
        btn.disabled = true;
      } else if (unlocked) {
        btn.className = 'upgrade-buy-btn';
        btn.textContent = 'Khởi hành';
        btn.addEventListener('click', () => {
          this.engine.selectMap(map.id);
          this.closeAllSheets();
        });
      } else {
        btn.className = 'upgrade-buy-btn owned';
        btn.textContent = 'Xem thuyền';
        btn.addEventListener('click', () => {
          this.openWorkshopSheet('boats');
        });
      }

      actions.appendChild(note);
      actions.appendChild(btn);
      card.appendChild(top);
      card.appendChild(sub);
      card.appendChild(actions);
      this.mapList.appendChild(card);
    }
  }

  private openJournalSheet(): void {
    this.closeAllSheets();
    this.renderJournal();
    this.backdrop.classList.remove('hidden');
    this.journalSheet.classList.remove('hidden');
  }

  private renderJournal(): void {
    const discoveredCount = Object.keys(this.save.collection).length;
    this.journalSub.textContent = `Đã gặp ${discoveredCount}/${CREATURES.length} sinh vật · ${this.save.totalCasts} chuyến câu`;

    // Milestone bar
    const claimable = getClaimableMilestones(this.save);
    const nextMilestone = COLLECTION_MILESTONES.find(
      (m) => !this.save.claimedMilestones.includes(m.id),
    );
    this.milestoneBar.innerHTML = '';
    if (claimable.length > 0) {
      const m = claimable[0];
      const text = document.createElement('div');
      text.className = 'milestone-bar-text';
      text.innerHTML = `<b>Mốc ${m.target} loài:</b> ${m.label} đã hoàn thành!`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'milestone-btn';
      btn.textContent = `Nhận +${m.reward}★`;
      btn.addEventListener('click', () => this.engine.claimMilestone(m.id));
      this.milestoneBar.appendChild(text);
      this.milestoneBar.appendChild(btn);
    } else if (nextMilestone) {
      this.milestoneBar.innerHTML = `<div class="milestone-bar-text">Mốc kế tiếp: <b>${discoveredCount}/${nextMilestone.target} loài</b> → Thưởng <b>+${nextMilestone.reward}★</b> (${nextMilestone.label})</div>`;
    } else {
      this.milestoneBar.innerHTML = `<div class="milestone-bar-text">🎉 Bạn đã hoàn thành trọn vẹn Bộ Sưu Tập Mây Lặng!</div>`;
    }

    // Filter chips
    this.journalFilters.innerHTML = '';
    const filters: Array<{ id: JournalFilter; label: string }> = [
      { id: 'all', label: `Tất cả (${CREATURES.length})` },
      ...MAPS.map((m) => ({
        id: m.id as JournalFilter,
        label: m.shortName,
      })),
    ];
    for (const f of filters) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = this.activeJournalFilter === f.id ? 'filter-chip active' : 'filter-chip';
      chip.textContent = f.label;
      chip.addEventListener('click', () => {
        this.activeJournalFilter = f.id;
        this.selectedCreatureId = null;
        this.renderJournal();
      });
      this.journalFilters.appendChild(chip);
    }

    // Creature Grid
    const list =
      this.activeJournalFilter === 'all'
        ? CREATURES
        : getCreaturesByMap(this.activeJournalFilter);

    this.journalGrid.innerHTML = '';
    for (const cr of list) {
      const rec = this.save.collection[cr.id];
      const discovered = Boolean(rec && rec.count > 0);

      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'journal-slot';
      if (cr.rarity === 'special') slot.classList.add('special-slot');
      if (!discovered) slot.classList.add('undiscovered');
      if (this.selectedCreatureId === cr.id) slot.classList.add('selected');

      if (discovered && (rec.hasCrown || rec.hasShiny)) {
        const badges = document.createElement('div');
        badges.className = 'slot-badges';
        badges.textContent = `${rec.hasCrown ? '👑' : ''}${rec.hasShiny ? '✦' : ''}`;
        slot.appendChild(badges);
      }

      const canvas = document.createElement('canvas');
      canvas.className = 'journal-canvas';
      canvas.width = 112;
      canvas.height = 88;
      renderCreatureThumbnail(canvas, cr.id, discovered, Boolean(rec?.hasShiny));

      const name = document.createElement('div');
      name.className = 'journal-slot-name';
      name.textContent = discovered ? cr.name : cr.rarity === 'special' ? '✦ ???' : '???';

      const depth = document.createElement('div');
      depth.className = 'journal-slot-depth';
      depth.textContent = discovered ? `${rec.bestCm}cm` : `${cr.minDepth}–${cr.maxDepth}m`;

      slot.appendChild(canvas);
      slot.appendChild(name);
      slot.appendChild(depth);
      slot.addEventListener('click', () => {
        this.selectedCreatureId = cr.id;
        this.renderJournal();
      });
      this.journalGrid.appendChild(slot);
    }

    // Detail preview card
    if (this.selectedCreatureId) {
      const cr = CREATURES.find((c) => c.id === this.selectedCreatureId);
      if (cr) {
        const rec = this.save.collection[cr.id];
        const discovered = Boolean(rec && rec.count > 0);
        const map = getMapById(cr.mapId);
        this.journalDetail.classList.remove('hidden');
        this.journalDetail.innerHTML = `
          <div class="detail-top">
            <span class="detail-name">${discovered ? cr.name : cr.rarity === 'special' ? 'Sinh vật Đặc biệt' : 'Chưa khám phá'}</span>
            <span class="rarity-pill rarity-${cr.rarity}">${getRarityLabel(cr.rarity)}</span>
          </div>
          <p class="detail-lore">${
            discovered
              ? `“${cr.lore}”`
              : `Sinh sống tại ${map.name}, độ sâu khoảng ${cr.minDepth}–${cr.maxDepth}m.`
          }</p>
          ${
            cr.specialCondition
              ? `<div class="condition-box"><b>Điều kiện xuất hiện:</b> ${cr.specialCondition.hint}</div>`
              : ''
          }
          <div class="detail-meta">${
            discovered
              ? `${map.shortName} · Gặp ${rec.count} lần · Kỷ lục: ${rec.bestCm}cm${rec.hasCrown ? ' 👑' : ''}${rec.hasShiny ? ' · ✦ Đã có Ánh Sao' : ''} · ${cr.value}★`
              : `Vùng trời: ${map.name} · Gợi ý: ${cr.minDepth}–${cr.maxDepth}m`
          }</div>
        `;
        return;
      }
    }

    this.journalDetail.classList.add('hidden');
  }

  public closeAllSheets(): void {
    this.backdrop.classList.add('hidden');
    this.summarySheet.classList.add('hidden');
    this.workshopSheet.classList.add('hidden');
    this.mapSheet.classList.add('hidden');
    this.journalSheet.classList.add('hidden');
  }
}
