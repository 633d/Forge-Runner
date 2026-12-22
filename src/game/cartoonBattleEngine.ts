import { forgeAudio } from './audio';
import { HERO_COMBAT_CONFIG } from './difficulty';
import { buildWaveForLevel, computeHeroStats, getLevelDef, isWeakToElement } from './items';
import { getSeasonThemeForLevel, type SeasonTheme } from './themes';
import type {
  ComputedStats,
  EnemyElementType,
  EquippedItems,
  FightSnapshot,
  GamePhase,
  LevelDefinition,
  SkeletonState,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  outline: boolean;
  shape: 'circle' | 'flame' | 'shard' | 'steam';
  rot: number;
  vrot: number;
  gravity: number;
}

interface BoneFragment {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  kind: 'bone' | 'rib' | 'skull';
  color: string;
  scale: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface FogPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
}

interface PropDef {
  x: number;
  kind: 'tree' | 'grave' | 'fence' | 'eyes';
  scale: number;
  flip: boolean;
  variant: number;
}

interface EnemyActor {
  state: SkeletonState;
  x: number;
  targetX: number;
  swing: number;
  hitFlash: number;
  squashX: number;
  squashY: number;
  atkTimer: number;
  bobPhase: number;
  attackCount: number;
  telegraphing: boolean;
  telegraphTimer: number;
}

export interface CartoonBattleCallbacks {
  onSnapshot: (snap: FightSnapshot) => void;
  onVictory: (level: number, isTower: boolean) => void;
  onDefeat: (level: number, isTower: boolean) => void;
}

const LOGICAL_W = 1280;
const LOGICAL_H = 460;
const GROUND_Y = 368;
const RUN_FORWARD_DURATION = HERO_COMBAT_CONFIG.runForwardSeconds;

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class CartoonBattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: CartoonBattleCallbacks;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTs = 0;
  private destroyed = false;

  private dpr = 1;
  private viewW = LOGICAL_W;
  private viewH = LOGICAL_H;

  private phase: GamePhase = 'MAP';
  private paused = false;
  private speed2x = false;
  private hitstop = 0;
  private shake = 0;
  private elapsed = 0;
  private snapAccum = 0;

  private runningForward = false;
  private runTimer = 0;
  private scrollX = 0;
  private incomingActors: EnemyActor[] = [];

  private heroLevel = 1;
  private activeLevel = 1;
  private isTower = false;
  private activeDef: LevelDefinition;
  private theme: SeasonTheme;
  private equipped: EquippedItems;
  private heroStats: ComputedStats;
  private heroHp = 100;
  private heroMaxHp = 100;
  private heroX = 330;
  private heroBaseX = 330;
  private heroSwing = 0;
  private heroHitFlash = 0;
  private heroShieldFlash = 0;
  private heroSquashX = 1;
  private heroSquashY = 1;
  private heroAtkTimer = 0.45;
  private heroBob = 0;

  // Tense combat states
  private moonSlashCount = 0;
  private blockTimer = 0;
  private blockCooldown = 0;
  private heartbeatAccum = 0;
  private slowMoTimer = 0;
  private pendingVictory = false;

  private activeActors: EnemyActor[] = [];
  private waveIndex = 0;

  private particles: Particle[] = [];
  private bones: BoneFragment[] = [];
  private shockwaves: Shockwave[] = [];
  private texts: FloatingText[] = [];
  private fogPuffs: FogPuff[] = [];
  private areaProps: PropDef[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialHeroLevel: number,
    initialLevelNumber: number,
    initialEquipped: EquippedItems,
    callbacks: CartoonBattleCallbacks
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context.');
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.heroLevel = initialHeroLevel;
    this.activeLevel = initialLevelNumber;
    this.isTower = false;
    this.activeDef = getLevelDef(initialLevelNumber, false);
    this.theme = getSeasonThemeForLevel(initialLevelNumber);
    this.equipped = initialEquipped;
    this.heroStats = computeHeroStats(initialHeroLevel, initialEquipped);
    this.heroMaxHp = this.heroStats.health;
    this.heroHp = this.heroMaxHp;

    this.activeActors = this.makeActorsForWave(this.activeDef, 0, false);
    this.buildFog();
    this.rebuildAreaProps(initialLevelNumber);

    this.handleResize();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(canvas);

    this.emitSnapshot();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private makeActorsForWave(def: LevelDefinition, waveIdx: number, offscreen: boolean): EnemyActor[] {
    const states = buildWaveForLevel(def, waveIdx);
    return states.map((state, pos) => {
      const targetX = state.isBoss ? 790 : states.length > 1 ? (pos === 0 ? 745 : 925) : 770;
      return {
        state,
        x: offscreen ? 1460 + pos * 170 : targetX + 160,
        targetX,
        swing: 0,
        hitFlash: 0,
        squashX: 1,
        squashY: 1,
        atkTimer: 0.72 + pos * 0.45,
        bobPhase: pos * 1.4,
        attackCount: 0,
        telegraphing: false,
        telegraphTimer: 0,
      };
    });
  }

  private buildFog(): void {
    this.fogPuffs = [];
    for (let i = 0; i < 8; i++) {
      this.fogPuffs.push({
        x: i * 190 + Math.random() * 80,
        y: 255 + (i % 3) * 32,
        rx: 130 + Math.random() * 75,
        ry: 24 + Math.random() * 14,
        speed: 14 + Math.random() * 12,
        alpha: 0.16 + Math.random() * 0.14,
      });
    }
  }

  private rebuildAreaProps(seedNum: number): void {
    const rand = seededRand(seedNum * 7919 + 42);
    const props: PropDef[] = [];
    const stripWidth = 2200;

    for (let i = 0; i < 8; i++) {
      props.push({
        x: 60 + i * (stripWidth / 8) + rand() * 90,
        kind: 'tree',
        scale: 0.8 + rand() * 0.45,
        flip: rand() > 0.5,
        variant: Math.floor(rand() * 3),
      });
    }
    for (let i = 0; i < 10; i++) {
      props.push({
        x: 100 + i * (stripWidth / 10) + rand() * 100,
        kind: 'grave',
        scale: 0.78 + rand() * 0.36,
        flip: rand() > 0.5,
        variant: Math.floor(rand() * 3),
      });
    }
    for (let i = 0; i < 7; i++) {
      props.push({
        x: 140 + i * (stripWidth / 7) + rand() * 110,
        kind: 'fence',
        scale: 0.9 + rand() * 0.25,
        flip: rand() > 0.5,
        variant: Math.floor(rand() * 2),
      });
    }
    for (let i = 0; i < 6; i++) {
      props.push({
        x: 180 + i * (stripWidth / 6) + rand() * 120,
        kind: 'eyes',
        scale: 0.85 + rand() * 0.35,
        flip: false,
        variant: Math.floor(rand() * 2),
      });
    }
    this.areaProps = props;
  }

  public syncState(
    heroLevel: number,
    selectedLevel: number,
    isTower: boolean,
    equipped: EquippedItems,
    phase: GamePhase
  ): void {
    const levelChanged = this.activeLevel !== selectedLevel || this.isTower !== isTower;
    this.heroLevel = heroLevel;
    this.activeLevel = selectedLevel;
    this.isTower = isTower;
    this.activeDef = getLevelDef(selectedLevel, isTower);
    this.theme = getSeasonThemeForLevel(isTower ? 8 : selectedLevel);
    this.equipped = equipped;
    this.heroStats = computeHeroStats(heroLevel, equipped);
    const oldMax = this.heroMaxHp;
    this.heroMaxHp = this.heroStats.health;

    if (phase === 'FIGHTING' && this.phase === 'FIGHTING') {
      // Live mid-fight gear swap: preserve exact HP percentage!
      if (this.heroHp > 0) {
        const pct = oldMax > 0 ? Math.max(0, Math.min(1, this.heroHp / oldMax)) : 1;
        this.heroHp = Math.max(1, Math.min(this.heroMaxHp, Math.round(this.heroMaxHp * pct)));
      }
      this.emitSnapshot();
      return;
    }

    if (phase !== 'FIGHTING') {
      this.heroHp = this.heroMaxHp;
      this.heroX = this.heroBaseX;
      this.heroSwing = 0;
      this.heroHitFlash = 0;
      this.runningForward = false;
      this.runTimer = 0;
      this.incomingActors = [];
      this.slowMoTimer = 0;
      this.pendingVictory = false;
      this.blockTimer = 0;
      this.blockCooldown = 0;
      if (levelChanged || phase === 'READY' || phase === 'MAP' || phase === 'DEFEAT') {
        this.waveIndex = 0;
        this.activeActors = this.makeActorsForWave(this.activeDef, 0, false);
        if (levelChanged) {
          this.scrollX = 0;
          this.rebuildAreaProps(isTower ? 1000 + selectedLevel : selectedLevel);
        }
      }
    }
    this.phase = phase;
    this.emitSnapshot();
  }

  public startFight(levelNumber: number, isTower = false, allow2x = false): void {
    this.activeLevel = levelNumber;
    this.isTower = isTower;
    this.activeDef = getLevelDef(levelNumber, isTower);
    this.theme = getSeasonThemeForLevel(isTower ? 8 : levelNumber);
    this.heroStats = computeHeroStats(this.heroLevel, this.equipped);
    this.heroMaxHp = this.heroStats.health;
    this.heroHp = this.heroMaxHp;
    this.waveIndex = 0;
    this.activeActors = this.makeActorsForWave(this.activeDef, 0, false);
    this.rebuildAreaProps(isTower ? 1000 + levelNumber : levelNumber);
    this.scrollX = 0;
    this.runningForward = false;
    this.runTimer = 0;
    this.incomingActors = [];
    this.heroX = this.heroBaseX;
    this.heroAtkTimer = 0.45;
    this.heroSwing = 0;
    this.moonSlashCount = 0;
    this.blockTimer = 0;
    this.blockCooldown = 0;
    this.heartbeatAccum = 0;
    this.slowMoTimer = 0;
    this.pendingVictory = false;
    this.particles = [];
    this.bones = [];
    this.shockwaves = [];
    this.texts = [];
    this.paused = false;
    if (!allow2x) this.speed2x = false;
    this.phase = 'FIGHTING';
    forgeAudio.unlock();
    forgeAudio.playStart();
    this.emitSnapshot();
  }

  public triggerBlock(): boolean {
    if (this.phase !== 'FIGHTING' || this.paused || this.pendingVictory) return false;
    if (this.blockCooldown > 0 || this.blockTimer > 0) return false;
    this.blockTimer = HERO_COMBAT_CONFIG.blockWindowSeconds;
    this.blockCooldown =
      HERO_COMBAT_CONFIG.blockWindowSeconds + HERO_COMBAT_CONFIG.blockCooldownSeconds;
    forgeAudio.unlock();
    forgeAudio.playBlockRaise();
    this.heroSquashX = 0.9;
    this.heroSquashY = 1.08;
    this.emitSnapshot();
    return true;
  }

  public togglePause(): void {
    if (this.phase !== 'FIGHTING') return;
    this.paused = !this.paused;
    this.emitSnapshot();
  }

  public setPaused(p: boolean): void {
    if (this.phase !== 'FIGHTING') return;
    this.paused = p;
    this.emitSnapshot();
  }

  public setSpeed2x(enabled: boolean): void {
    this.speed2x = enabled;
    this.emitSnapshot();
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private handleResize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(180, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = width;
    this.viewH = height;
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
  }

  private loop = (now: number): void => {
    if (this.destroyed) return;
    const rawDt = Math.min(Math.max((now - this.lastTs) / 1000, 0), 0.05);
    this.lastTs = now;

    if (!this.paused) {
      let dt = this.phase === 'FIGHTING' && this.speed2x ? rawDt * 2 : rawDt;
      if (this.slowMoTimer > 0) {
        this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
        dt = rawDt * HERO_COMBAT_CONFIG.finalBlowTimeScale;
        if (this.slowMoTimer <= 0 && this.pendingVictory) {
          this.pendingVictory = false;
          this.phase = 'VICTORY';
          this.emitSnapshot();
          this.callbacks.onVictory(this.activeLevel, this.isTower);
        }
      }
      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - rawDt);
        this.shake = Math.max(0, this.shake - rawDt * 28);
      } else {
        this.update(dt);
      }
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.elapsed += dt;
    this.shake = Math.max(0, this.shake - dt * 36);

    if (this.blockTimer > 0) this.blockTimer = Math.max(0, this.blockTimer - dt);
    if (this.blockCooldown > 0) this.blockCooldown = Math.max(0, this.blockCooldown - dt);

    for (const f of this.fogPuffs) {
      f.x -= (f.speed + (this.runningForward ? 210 : 0)) * dt;
      if (f.x < -f.rx - 40) f.x = LOGICAL_W + f.rx + 40;
    }

    this.heroBob += dt * (this.runningForward ? 15 : this.phase === 'FIGHTING' ? 7 : 3.2);
    this.heroHitFlash = Math.max(0, this.heroHitFlash - dt * 6);
    this.heroShieldFlash = Math.max(0, this.heroShieldFlash - dt * 4.5);
    this.heroSwing = Math.max(0, this.heroSwing - dt);
    this.heroSquashX += (1 - this.heroSquashX) * Math.min(1, dt * 12);
    this.heroSquashY += (1 - this.heroSquashY) * Math.min(1, dt * 12);

    for (const a of this.activeActors) {
      a.bobPhase += dt * (this.phase === 'FIGHTING' ? 6.5 : 2.8);
      a.hitFlash = Math.max(0, a.hitFlash - dt * 6);
      a.swing = Math.max(0, a.swing - dt);
      a.squashX += (1 - a.squashX) * Math.min(1, dt * 12);
      a.squashY += (1 - a.squashY) * Math.min(1, dt * 12);
    }

    if (this.phase === 'FIGHTING' && !this.pendingVictory) {
      // Subtle heartbeat sound while below 30% HP!
      if (this.heroMaxHp > 0 && this.heroHp > 0 && this.heroHp / this.heroMaxHp < HERO_COMBAT_CONFIG.lowHpThreshold) {
        this.heartbeatAccum += dt / (this.speed2x ? 2 : 1);
        if (this.heartbeatAccum >= 0.92) {
          this.heartbeatAccum = 0;
          forgeAudio.playHeartbeat();
        }
      } else {
        this.heartbeatAccum = 0.65;
      }

      if (this.runningForward && this.incomingActors.length > 0) {
        this.runTimer -= dt;
        const progress = 1 - Math.max(0, this.runTimer / RUN_FORWARD_DURATION);
        this.scrollX += 460 * dt;
        const heroTarget = 430;
        this.heroX += (heroTarget - this.heroX) * Math.min(1, dt * 4.5);

        for (let i = 0; i < this.incomingActors.length; i++) {
          const act = this.incomingActors[i];
          const startX = 1460 + i * 170;
          act.x = startX - (startX - act.targetX) * Math.min(1, progress * 1.04);
          act.bobPhase += dt * 4;
        }

        if (this.runTimer <= 0) {
          this.runningForward = false;
          this.waveIndex += 1;
          this.activeActors = this.incomingActors;
          this.incomingActors = [];
          this.heroAtkTimer = 0.42;
          this.emitSnapshot();
        }
      } else {
        const live = this.activeActors.filter((a) => a.state.hp > 0);
        const heroTargetX = 505;
        this.heroX += (heroTargetX - this.heroX) * Math.min(1, dt * 5.2);

        // Front enemy stands at 745, back enemy slides forward once front dies!
        for (let i = 0; i < live.length; i++) {
          const act = live[i];
          const slotTarget = act.state.isBoss ? 790 : i === 0 ? 745 : 920;
          act.x += (slotTarget - act.x) * Math.min(1, dt * 5.2);
        }

        this.heroAtkTimer -= dt;
        if (this.heroAtkTimer <= 0 && live.length > 0 && this.heroHp > 0) {
          this.performHeroAttack(live);
          this.heroAtkTimer = HERO_COMBAT_CONFIG.attackIntervalSeconds;
        }

        // Enemies attack & telegraph heavy hits!
        for (const act of live) {
          if (this.heroHp <= 0 || act.state.hp <= 0 || this.pendingVictory) continue;

          if (act.telegraphing) {
            act.telegraphTimer -= dt;
            if (act.telegraphTimer <= 0) {
              act.telegraphing = false;
              this.performSkeletonAttack(act, true);
              act.atkTimer = act.state.isBoss
                ? HERO_COMBAT_CONFIG.bossAttackIntervalSeconds
                : HERO_COMBAT_CONFIG.skeletonAttackIntervalSeconds;
            }
            continue;
          }

          act.atkTimer -= dt;
          if (act.atkTimer <= 0) {
            act.attackCount += 1;
            const heavyEvery = act.state.isBoss
              ? HERO_COMBAT_CONFIG.heavyHitBossEveryN
              : HERO_COMBAT_CONFIG.heavyHitEveryN;
            if (act.attackCount % heavyEvery === 0) {
              act.telegraphing = true;
              act.telegraphTimer = HERO_COMBAT_CONFIG.telegraphDurationSeconds;
              forgeAudio.playWarning();
              this.spawnText(
                act.x,
                GROUND_Y - (act.state.isBoss ? 210 : 165),
                'HEAVY!',
                '#FDE047',
                1.05
              );
              this.emitSnapshot();
            } else {
              this.performSkeletonAttack(act, false);
              act.atkTimer = act.state.isBoss
                ? HERO_COMBAT_CONFIG.bossAttackIntervalSeconds
                : HERO_COMBAT_CONFIG.skeletonAttackIntervalSeconds;
            }
          }
        }
      }
    } else if (!this.pendingVictory) {
      this.heroX += (this.heroBaseX - this.heroX) * Math.min(1, dt * 5);
      for (const act of this.activeActors) {
        act.x += (act.targetX + 160 - act.x) * Math.min(1, dt * 5);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += (p.vx - (this.runningForward ? 260 : 0)) * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rot += p.vrot * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Update bouncing bone fragments
    for (let i = this.bones.length - 1; i >= 0; i--) {
      const b = this.bones[i];
      b.x += (b.vx - (this.runningForward ? 260 : 0)) * dt;
      b.y += b.vy * dt;
      b.vy += 880 * dt;
      b.rot += b.vrot * dt;
      if (b.y > GROUND_Y) {
        b.y = GROUND_Y;
        b.vy = -Math.abs(b.vy) * 0.44;
        b.vx *= 0.72;
        b.vrot *= 0.68;
      }
      b.life -= dt;
      if (b.life <= 0) this.bones.splice(i, 1);
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const p = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.r = sw.maxR * p;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    // Update floating damage numbers
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.22, dt);
      t.life -= dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    this.snapAccum += dt;
    if (this.snapAccum >= 0.06) {
      this.snapAccum = 0;
      this.emitSnapshot();
    }
  }

  private handleEnemyDefeated(actor: EnemyActor): void {
    const skel = actor.state;
    const isBoss = skel.isBoss;
    forgeAudio.playEnemyDefeat(isBoss);
    this.spawnBoneBurst(actor.x, GROUND_Y - (isBoss ? 86 : 64), skel.element, isBoss);
    this.shockwaves.push({
      x: actor.x,
      y: GROUND_Y - (isBoss ? 88 : 66),
      r: 12,
      maxR: isBoss ? 145 : 95,
      color: skel.element === 'fire' ? '#FB923C' : skel.element === 'ice' ? '#7DD3FC' : '#FFF8E7',
      life: 0.34,
      maxLife: 0.34,
    });
    this.shake = isBoss ? 18 : 13;

    // Remove dead enemy from live list
    this.activeActors = this.activeActors.filter((a) => a.state.hp > 0);

    if (this.activeActors.length > 0) {
      // Another enemy in the SAME wave is still alive — keep fighting!
      this.emitSnapshot();
      return;
    }

    // Entire wave cleared! Check if more waves remain
    if (this.waveIndex < this.activeDef.waves.length - 1) {
      this.runningForward = true;
      this.runTimer = RUN_FORWARD_DURATION;
      this.incomingActors = this.makeActorsForWave(this.activeDef, this.waveIndex + 1, true);
      this.emitSnapshot();
    } else if (!this.pendingVictory) {
      // Dramatic slow-motion final blow!
      this.pendingVictory = true;
      this.slowMoTimer = HERO_COMBAT_CONFIG.finalBlowSlowMoSeconds;
      this.shake = isBoss ? 22 : 16;
      this.spawnText(
        actor.x,
        GROUND_Y - (isBoss ? 200 : 155),
        'FINISH!',
        '#FDE047',
        1.45
      );
      this.emitSnapshot();
    }
  }

  private performHeroAttack(liveTargets: EnemyActor[]): void {
    if (liveTargets.length === 0) return;
    this.heroSwing = 0.28;
    this.heroSquashX = 1.24;
    this.heroSquashY = 0.82;

    const wEl = this.heroStats.weaponElement;
    const isMoon = wEl === 'moon';
    let isMoonCleave = false;
    if (isMoon) {
      this.moonSlashCount = (this.moonSlashCount + 1) % 3;
      isMoonCleave = this.moonSlashCount === 0;
    }

    const targets = isMoonCleave ? [...liveTargets] : [liveTargets[0]];
    const critChance = Math.min(
      HERO_COMBAT_CONFIG.critMaxChance,
      HERO_COMBAT_CONFIG.critBaseChance + this.heroStats.luck * HERO_COMBAT_CONFIG.critPerLuck
    );
    const lowHpRage =
      this.heroMaxHp > 0 && this.heroHp / this.heroMaxHp < HERO_COMBAT_CONFIG.lowHpThreshold;

    let anyCounter = false;
    let anyCrit = false;

    if (isMoonCleave) {
      this.shockwaves.push({
        x: liveTargets[0].x + 25,
        y: GROUND_Y - 82,
        r: 18,
        maxR: 220,
        color: '#E0F2FE',
        life: 0.36,
        maxLife: 0.36,
      });
    }

    for (const target of targets) {
      const skel = target.state;
      if (skel.hp <= 0) continue;

      const isCrit = Math.random() < critChance;
      const isCounter = isWeakToElement(skel.element, wEl);
      if (isCrit) anyCrit = true;
      if (isCounter) anyCounter = true;

      let raw = this.heroStats.attack - skel.defense * 0.5;
      raw = Math.max(4, raw);
      if (lowHpRage) raw *= HERO_COMBAT_CONFIG.lowHpAttackBonus;
      if (isCrit) raw *= HERO_COMBAT_CONFIG.critMultiplier;
      if (isCounter) raw *= HERO_COMBAT_CONFIG.elementWeakMultiplier;
      const dmg = Math.max(2, Math.round(raw));

      skel.hp = Math.max(0, skel.hp - dmg);
      target.hitFlash = 1;
      target.squashX = 0.78;
      target.squashY = 1.24;

      const isSteamHit = wEl === 'steam';
      const isFireHit = wEl === 'fire';
      const isIceHit = wEl === 'ice';

      const impactColor = isMoon
        ? '#E0F2FE'
        : isCounter
          ? isSteamHit
            ? '#E0F2FE'
            : isFireHit
              ? '#FB923C'
              : '#7DD3FC'
          : isCrit
            ? '#FDE047'
            : '#FFFFFF';

      if (isMoon) {
        forgeAudio.playElementHit('moon', isCrit || isCounter || isMoonCleave);
        this.spawnBurst(target.x - 18, GROUND_Y - 82, isMoonCleave ? 20 : 12, '#E0F2FE', isMoonCleave ? 280 : 190);
      } else if (isSteamHit) {
        forgeAudio.playElementHit('steam', isCrit || isCounter);
        this.spawnSteamBurst(target.x - 18, GROUND_Y - 78, isCounter ? 22 : 12);
      } else if (isFireHit) {
        forgeAudio.playElementHit('fire', isCrit || isCounter);
        this.spawnFireBurst(target.x - 18, GROUND_Y - 78, isCounter ? 22 : 12);
      } else if (isIceHit) {
        forgeAudio.playElementHit('ice', isCrit || isCounter);
        this.spawnIceBurst(target.x - 18, GROUND_Y - 78, isCounter ? 22 : 12);
      } else {
        forgeAudio.playHit(isCrit);
        this.spawnBurst(target.x - 18, GROUND_Y - 76, isCrit ? 14 : 8, impactColor, isCrit ? 220 : 170);
      }

      const prefix = isMoonCleave
        ? 'MOON CLEAVE! '
        : isCounter
          ? isMoon
            ? 'MOON 2×! '
            : isSteamHit
              ? 'STEAM 2×! '
              : isFireHit
                ? 'FIRE 2×! '
                : 'ICE 2×! '
          : isCrit
            ? 'CRIT! '
            : '';
      const label = `${prefix}-${dmg}`;
      this.spawnText(
        target.x,
        GROUND_Y - (skel.isBoss ? 195 : 154),
        label,
        lowHpRage && !isCounter && !isMoon ? '#FCA5A5' : impactColor,
        isMoonCleave || (isCounter && isCrit) ? 1.4 : isCounter ? 1.25 : isCrit ? 1.15 : 0.96
      );

      if (skel.hp <= 0) {
        this.handleEnemyDefeated(target);
      }
    }

    if (anyCounter || anyCrit || isMoonCleave) {
      this.hitstop = anyCounter && anyCrit ? 0.06 : 0.042;
      this.shake = Math.max(this.shake, anyCounter && anyCrit ? 15 : isMoonCleave ? 13 : anyCounter ? 11 : 7);
      this.shockwaves.push({
        x: liveTargets[0].x - 14,
        y: GROUND_Y - (liveTargets[0].state.isBoss ? 96 : 76),
        r: 10,
        maxR: anyCounter && anyCrit ? 120 : anyCounter ? 90 : 65,
        color: isMoon ? '#E0F2FE' : anyCounter ? '#FB923C' : '#FDE047',
        life: 0.25,
        maxLife: 0.25,
      });
    } else {
      this.shake = Math.max(this.shake, 3);
    }
  }

  private performSkeletonAttack(attacker: EnemyActor, isHeavy: boolean): void {
    const skel = attacker.state;
    attacker.swing = 0.34;
    attacker.squashX = isHeavy ? 1.32 : 1.2;
    attacker.squashY = isHeavy ? 0.78 : 0.86;

    let raw = Math.max(3, skel.attack - this.heroStats.defense * 0.72);
    if (isHeavy) raw *= HERO_COMBAT_CONFIG.heavyHitMultiplier;

    // Mist Shield reduces incoming fire & ice damage by 30%!
    const shieldEl = this.heroStats.shieldElement;
    const isMistBlocked =
      shieldEl === 'steam' && (skel.element === 'fire' || skel.element === 'ice');
    if (isMistBlocked) {
      raw = Math.max(2, raw * (1 - HERO_COMBAT_CONFIG.mistShieldReduction));
    }

    // Active player BLOCK (Space / button): 75% less on heavy hits, 35% less on normal!
    const playerBlocked = this.blockTimer > 0;
    if (playerBlocked) {
      raw = Math.max(
        1,
        raw * (1 - (isHeavy ? HERO_COMBAT_CONFIG.blockHeavyReduction : HERO_COMBAT_CONFIG.blockNormalReduction))
      );
      this.heroShieldFlash = 1;
      forgeAudio.playBlockSuccess();
      this.hitstop = isHeavy ? 0.065 : 0.03;
      this.shockwaves.push({
        x: this.heroX + 10,
        y: GROUND_Y - 62,
        r: 12,
        maxR: isHeavy ? 105 : 70,
        color: '#E0F2FE',
        life: 0.28,
        maxLife: 0.28,
      });
      if (isHeavy) this.blockTimer = 0; // consume guard on successful heavy block
    }

    const dmg = Math.round(raw);
    this.heroHp = Math.max(0, this.heroHp - dmg);
    this.heroHitFlash = playerBlocked ? 0.3 : 1;
    this.heroSquashX = playerBlocked ? 0.92 : 0.82;
    this.heroSquashY = playerBlocked ? 1.08 : 1.18;

    // Tier 3 Shield hit flash + protective ripple ring!
    if (this.equipped.shield && this.equipped.shield.tier === 3) {
      this.heroShieldFlash = 1;
      const shColor =
        shieldEl === 'steam'
          ? '#5EEAD4'
          : shieldEl === 'fire'
            ? '#FB923C'
            : shieldEl === 'ice'
              ? '#7DD3FC'
              : '#FDE047';
      this.shockwaves.push({
        x: this.heroX - 18,
        y: GROUND_Y - 56,
        r: 14,
        maxR: 82,
        color: shColor,
        life: 0.28,
        maxLife: 0.28,
      });
    }

    if (!playerBlocked) forgeAudio.playHeroHurt(isMistBlocked);
    if (skel.element === 'fire') this.spawnFireBurst(this.heroX + 18, GROUND_Y - 68, isHeavy ? 14 : 8);
    else if (skel.element === 'ice') this.spawnIceBurst(this.heroX + 18, GROUND_Y - 68, isHeavy ? 14 : 8);
    else this.spawnBurst(this.heroX + 18, GROUND_Y - 68, isHeavy ? 14 : 8, '#EF4444', isHeavy ? 210 : 150);

    this.spawnText(
      this.heroX,
      GROUND_Y - 148,
      playerBlocked
        ? isHeavy
          ? `BLOCKED! -${dmg}`
          : `BLOCK -${dmg}`
        : isHeavy
          ? `HEAVY -${dmg}!`
          : isMistBlocked
            ? `MIST -${dmg}`
            : `-${dmg}`,
      playerBlocked ? '#BAE6FD' : isHeavy ? '#FDE047' : isMistBlocked ? '#A7F3D0' : '#FCA5A5',
      playerBlocked ? 1.2 : isHeavy ? 1.15 : 0.95
    );
    this.shake = Math.max(this.shake, playerBlocked ? 5 : isHeavy ? 11 : 4);

    // Elemental shield counter!
    if (this.equipped.shield && skel.hp > 0 && this.heroHp > 0 && shieldEl !== 'none') {
      const isCounter = isWeakToElement(skel.element, shieldEl);
      const reflect = Math.max(2, Math.round((4 + this.heroLevel * 1.6) * (isCounter ? 2 : 1)));
      skel.hp = Math.max(0, skel.hp - reflect);
      const elColor = shieldEl === 'steam' ? '#A7F3D0' : shieldEl === 'fire' ? '#FB923C' : '#7DD3FC';
      if (shieldEl === 'steam') this.spawnSteamBurst(attacker.x - 10, GROUND_Y - 70, isCounter ? 10 : 6);
      else if (shieldEl === 'fire') this.spawnFireBurst(attacker.x - 10, GROUND_Y - 70, isCounter ? 10 : 6);
      else this.spawnIceBurst(attacker.x - 10, GROUND_Y - 70, isCounter ? 10 : 6);

      this.spawnText(
        attacker.x,
        GROUND_Y - (skel.isBoss ? 165 : 122),
        isCounter ? `SHIELD 2× -${reflect}` : `-${reflect}`,
        elColor,
        isCounter ? 1.0 : 0.82
      );
      if (skel.hp <= 0) {
        this.handleEnemyDefeated(attacker);
        return;
      }
    }

    if (this.heroHp <= 0) {
      this.phase = 'DEFEAT';
      forgeAudio.playDefeat();
      this.shake = 12;
      this.emitSnapshot();
      this.callbacks.onDefeat(this.activeLevel, this.isTower);
    }
  }

  private spawnBurst(x: number, y: number, count: number, color: string, speed: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - speed * 0.45,
        size: 5 + Math.random() * 6,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color,
        outline: true,
        shape: 'circle',
        rot: 0,
        vrot: 0,
        gravity: 620,
      });
    }
  }

  private spawnFireBurst(x: number, y: number, count: number): void {
    const colors = ['#FDE047', '#F97316', '#EF4444'];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.4;
      const mag = 90 + Math.random() * 210;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 90,
        size: 7 + Math.random() * 9,
        life: 0.4 + Math.random() * 0.32,
        maxLife: 0.72,
        color: colors[i % colors.length],
        outline: true,
        shape: 'flame',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        gravity: -210, // embers float upward!
      });
    }
  }

  private spawnIceBurst(x: number, y: number, count: number): void {
    const colors = ['#FFFFFF', '#BAE6FD', '#38BDF8'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = 110 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 80,
        size: 7 + Math.random() * 8,
        life: 0.36 + Math.random() * 0.28,
        maxLife: 0.64,
        color: colors[i % colors.length],
        outline: true,
        shape: 'shard',
        rot: angle,
        vrot: (Math.random() - 0.5) * 14,
        gravity: 480,
      });
    }
  }

  private spawnSteamBurst(x: number, y: number, count: number): void {
    const colors = ['#FFFFFF', '#E0F2FE', '#FED7AA', '#CCFBF1'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = 70 + Math.random() * 170;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 26,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 105,
        size: 9 + Math.random() * 12,
        life: 0.48 + Math.random() * 0.36,
        maxLife: 0.84,
        color: colors[i % colors.length],
        outline: false,
        shape: 'steam',
        rot: 0,
        vrot: 0,
        gravity: -160,
      });
    }
  }

  private spawnBoneBurst(x: number, y: number, element: EnemyElementType, isBoss: boolean): void {
    const color =
      element === 'fire' ? '#FCA5A5' : element === 'ice' ? '#BAE6FD' : '#F8FAFC';
    const count = isBoss ? 14 : 8;
    const scale = isBoss ? 1.25 : 1;

    // Flying skull!
    this.bones.push({
      x,
      y: y - 34,
      vx: (Math.random() - 0.35) * 210,
      vy: -340 - Math.random() * 120,
      rot: 0,
      vrot: (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 4),
      life: 1.5,
      maxLife: 1.5,
      kind: 'skull',
      color,
      scale,
    });

    for (let i = 0; i < count; i++) {
      this.bones.push({
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 34,
        vx: (Math.random() - 0.5) * 340,
        vy: -190 - Math.random() * 240,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        life: 1.25 + Math.random() * 0.4,
        maxLife: 1.65,
        kind: i % 2 === 0 ? 'bone' : 'rib',
        color,
        scale: (0.85 + Math.random() * 0.35) * scale,
      });
    }

    if (element === 'fire') this.spawnFireBurst(x, y, isBoss ? 28 : 16);
    else if (element === 'ice') this.spawnIceBurst(x, y, isBoss ? 28 : 16);
    else this.spawnBurst(x, y, isBoss ? 24 : 14, '#FFF8E7', 260);
  }

  private spawnText(x: number, y: number, text: string, color: string, scale: number): void {
    this.texts.push({
      x: x + (Math.random() - 0.5) * 32,
      y,
      vy: -102,
      text,
      color,
      life: 0.92,
      maxLife: 0.92,
      scale,
    });
  }

  private emitSnapshot(): void {
    const actors =
      this.runningForward && this.incomingActors.length > 0
        ? this.incomingActors
        : this.activeActors.length > 0
          ? this.activeActors
          : [];
    const shownWaveIdx =
      this.runningForward && this.incomingActors.length > 0 ? this.waveIndex + 1 : this.waveIndex;
    const front = actors[0]?.state ?? buildWaveForLevel(this.activeDef, 0)[0];

    this.callbacks.onSnapshot({
      phase: this.phase,
      heroHp: Math.ceil(this.heroHp),
      heroMaxHp: this.heroMaxHp,
      heroLevel: this.heroLevel,
      skeletonHp: Math.ceil(front.hp),
      skeletonMaxHp: front.maxHp,
      skeletonLevel: this.activeDef.level,
      skeletonElement: front.element,
      skeletonIsBoss: front.isBoss,
      skeletonName: front.name,
      waveIndex: shownWaveIdx,
      waveCount: this.activeDef.waves.length,
      activeEnemies: actors.map((a) => ({
        name: a.state.name,
        element: a.state.element,
        hp: Math.ceil(a.state.hp),
        maxHp: a.state.maxHp,
        isBoss: a.state.isBoss,
        telegraphing: a.telegraphing,
      })),
      isHard: this.activeDef.isHard,
      isTower: this.isTower,
      towerFloor: this.isTower ? this.activeDef.level : 0,
      paused: this.paused,
      speed2x: this.speed2x,
      lowHpRage:
        this.phase === 'FIGHTING' &&
        this.heroMaxHp > 0 &&
        this.heroHp > 0 &&
        this.heroHp / this.heroMaxHp < HERO_COMBAT_CONFIG.lowHpThreshold,
      enemyTelegraphing: actors.some((a) => a.telegraphing && a.state.hp > 0),
      blockActive: this.blockTimer > 0,
      blockCooldown: this.blockCooldown,
      moonSlashStep: this.moonSlashCount,
      slowMo: this.slowMoTimer > 0,
    });
  }

  // -------------------- Season 1 Eerie Dusk Cartoon Rendering --------------------

  private render(): void {
    const ctx = this.ctx;
    const th = this.theme;
    const isBoss = this.activeDef.isBossLevel || this.isTower;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const scaleX = this.viewW / LOGICAL_W;
    const scaleY = this.viewH / LOGICAL_H;
    const scale = Math.min(scaleX, scaleY);
    const drawW = LOGICAL_W * scale;
    const drawH = LOGICAL_H * scale;
    const offsetX = (this.viewW - drawW) / 2;
    const offsetY = this.viewH - drawH;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.viewH);
    if (isBoss) {
      skyGrad.addColorStop(0, th.bossSkyTop);
      skyGrad.addColorStop(0.58, th.bossSkyMid);
      skyGrad.addColorStop(1, th.bossSkyBottom);
    } else {
      skyGrad.addColorStop(0, th.skyTop);
      skyGrad.addColorStop(0.62, th.skyMid);
      skyGrad.addColorStop(1, th.skyBottom);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.fillStyle = th.groundFill;
    ctx.fillRect(0, offsetY + (GROUND_Y - 12) * scale, this.viewW, this.viewH);

    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 1.6 : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 1.2 : 0;

    ctx.translate(offsetX + sx, offsetY + sy);
    ctx.scale(scale, scale);

    this.renderEerieScenery(ctx, isBoss);

    if (this.phase !== 'MAP') {
      if (this.activeDef.isBossLevel) {
        this.renderBoneThrone(ctx, 845);
      }
      this.renderHero(ctx);

      if (this.runningForward && this.incomingActors.length > 0) {
        for (let i = this.incomingActors.length - 1; i >= 0; i--) {
          const act = this.incomingActors[i];
          this.renderSkeleton(ctx, act, false);
        }
      } else {
        // Render back enemy first so front overlaps cleanly
        for (let i = this.activeActors.length - 1; i >= 0; i--) {
          const act = this.activeActors[i];
          if (act.state.hp > 0) {
            this.renderSkeleton(ctx, act, true);
          }
        }
      }
    }

    this.renderShockwaves(ctx);
    this.renderBones(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    ctx.restore();
  }

  private renderEerieScenery(ctx: CanvasRenderingContext2D, isBoss: boolean): void {
    const th = this.theme;
    const INK = th.outline;

    ctx.save();
    ctx.fillStyle = th.moonGlow;
    ctx.beginPath();
    ctx.arc(640, 118, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isBoss ? '#E9D5FF' : th.moonFill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(640, 118, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = th.moonCrater;
    ctx.beginPath();
    ctx.arc(618, 102, 11, 0, Math.PI * 2);
    ctx.arc(662, 134, 8, 0, Math.PI * 2);
    ctx.arc(648, 92, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#F5F3FF';
    for (let i = 0; i < 16; i++) {
      const x = ((i * 173 + 60) % (LOGICAL_W + 200)) - 100;
      const y = 34 + (i * 47) % 145;
      const tw = 0.45 + 0.55 * Math.sin(this.elapsed * 2.2 + i);
      ctx.globalAlpha = tw * 0.85;
      ctx.beginPath();
      ctx.arc(x, y, i % 3 === 0 ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const farShift = -((this.scrollX * 0.25) % 640);
    ctx.fillStyle = th.farHillFill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-640 + farShift, 326);
    for (let x = -640; x <= 2200; x += 320) {
      ctx.quadraticCurveTo(x + 160 + farShift, 195 + ((x / 320) % 2 === 0 ? 0 : 28), x + 320 + farShift, 326);
    }
    ctx.lineTo(2000, 480);
    ctx.lineTo(-400, 480);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (const f of this.fogPuffs) {
      ctx.save();
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = '#E9D5FF';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.rx, f.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const midShift = -((this.scrollX * 0.5) % 640);
    ctx.fillStyle = th.midHillFill;
    ctx.beginPath();
    ctx.moveTo(-640 + midShift, 342);
    for (let x = -640; x <= 2200; x += 320) {
      ctx.quadraticCurveTo(x + 160 + midShift, 250 + ((x / 320) % 2 === 0 ? 22 : -10), x + 320 + midShift, 342);
    }
    ctx.lineTo(2000, 480);
    ctx.lineTo(-400, 480);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const stripW = 2200;
    for (const p of this.areaProps) {
      const sx = ((p.x - this.scrollX * 0.88) % stripW + stripW) % stripW - 220;
      if (sx < -160 || sx > LOGICAL_W + 160) continue;
      if (isBoss && this.phase !== 'MAP' && sx > 720 && sx < 970 && p.kind === 'tree') continue;

      if (p.kind === 'tree') this.drawDeadTree(ctx, sx, 326, p.scale, p.flip, p.variant);
      else if (p.kind === 'grave') this.drawGravestone(ctx, sx, 328, p.scale, p.variant);
      else if (p.kind === 'fence') this.drawBrokenFence(ctx, sx, 330, p.scale, p.variant);
      else this.drawGlowingEyes(ctx, sx, 304, p.scale, p.variant);
    }

    ctx.fillStyle = th.groundFill;
    ctx.fillRect(-200, 322, 1680, 160);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-200, 322);
    ctx.lineTo(1480, 322);
    ctx.stroke();

    ctx.fillStyle = th.roadFill;
    ctx.beginPath();
    ctx.roundRect(-160, 340, 1600, 62, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = th.roadPebble;
    const pebbleOffset = -(this.scrollX % 145);
    for (let x = pebbleOffset; x <= 1400; x += 145) {
      ctx.beginPath();
      ctx.ellipse(x, 382, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.fillStyle = th.fogColor;
    ctx.fillRect(-100, 316, 1480, 22);
    ctx.restore();
  }

  private drawDeadTree(ctx: CanvasRenderingContext2D, x: number, baseY: number, scale: number, flip: boolean, variant: number): void {
    const th = this.theme;
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale((flip ? -1 : 1) * scale, scale);
    ctx.fillStyle = th.propDark;
    ctx.strokeStyle = th.outline;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-9, -92);
    ctx.lineTo(-34, -126);
    ctx.lineTo(-22, -130);
    ctx.lineTo(-6, -104);
    ctx.lineTo(2, -144 + variant * 12);
    ctx.lineTo(12, -140 + variant * 12);
    ctx.lineTo(8, -96);
    ctx.lineTo(36, -118);
    ctx.lineTo(40, -108);
    ctx.lineTo(10, -82);
    ctx.lineTo(16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawGravestone(ctx: CanvasRenderingContext2D, x: number, baseY: number, scale: number, variant: number): void {
    const th = this.theme;
    ctx.save();
    ctx.translate(x, baseY);
    ctx.rotate(variant === 0 ? -0.07 : variant === 1 ? 0.08 : 0.02);
    ctx.scale(scale, scale);
    ctx.fillStyle = th.propMid;
    ctx.strokeStyle = th.outline;
    ctx.lineWidth = 3.2;
    if (variant === 2) {
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-10, -34);
      ctx.lineTo(0, -48);
      ctx.lineTo(10, -34);
      ctx.lineTo(12, 0);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-16, -28);
      ctx.arc(0, -28, 16, Math.PI, Math.PI * 2);
      ctx.lineTo(16, 0);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, -16);
    ctx.moveTo(-6, -26);
    ctx.lineTo(6, -26);
    ctx.stroke();
    ctx.restore();
  }

  private drawBrokenFence(ctx: CanvasRenderingContext2D, x: number, baseY: number, scale: number, variant: number): void {
    const th = this.theme;
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = th.propDark;
    ctx.strokeStyle = th.outline;
    ctx.lineWidth = 3;
    ctx.fillRect(-38, -28, 76, 8);
    ctx.strokeRect(-38, -28, 76, 8);
    const posts = [-30, -10, 10, 30];
    posts.forEach((px, idx) => {
      ctx.save();
      ctx.translate(px, 0);
      if (idx === (variant === 0 ? 2 : 1)) ctx.rotate(0.24);
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(-5, -36);
      ctx.lineTo(0, -44);
      ctx.lineTo(5, -36);
      ctx.lineTo(5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  private drawGlowingEyes(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, variant: number): void {
    const blink = Math.sin(this.elapsed * 1.4 + x * 0.05) > 0.94;
    if (blink) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = variant === 0 ? this.theme.eyeColor : '#F472B6';
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6, 0, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderBoneThrone(ctx: CanvasRenderingContext2D, x: number): void {
    const INK = this.theme.outline;
    ctx.save();
    ctx.translate(x, GROUND_Y - 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#3B2C4A';
    ctx.beginPath();
    ctx.roundRect(-115, -24, 230, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E2DCEB';
    ctx.beginPath();
    ctx.moveTo(-88, -24);
    ctx.lineTo(-106, -155);
    ctx.lineTo(-68, -220);
    ctx.lineTo(-32, -198);
    ctx.lineTo(0, -250);
    ctx.lineTo(32, -198);
    ctx.lineTo(68, -220);
    ctx.lineTo(106, -155);
    ctx.lineTo(88, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.roundRect(-52, -142, 104, 118, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, -214, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-8, -216, 4.5, 0, Math.PI * 2);
    ctx.arc(8, -216, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E2DCEB';
    ctx.beginPath();
    ctx.roundRect(-102, -88, 42, 18, 8);
    ctx.roundRect(60, -88, 42, 18, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private renderHero(ctx: CanvasRenderingContext2D): void {
    const INK = this.theme.outline;
    const victoryHop = this.phase === 'VICTORY' ? Math.abs(Math.sin(this.elapsed * 9)) * 26 : 0;
    const bob = Math.sin(this.heroBob) * (this.runningForward ? 7 : 4);
    const isFlash = this.heroHitFlash > 0.25;

    ctx.fillStyle = 'rgba(22, 11, 33, 0.45)';
    ctx.beginPath();
    ctx.ellipse(this.heroX, GROUND_Y + 6, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(this.heroX, GROUND_Y - victoryHop + bob);
    ctx.scale(this.heroSquashX, this.heroSquashY);
    if (this.phase === 'DEFEAT') {
      ctx.rotate(-Math.PI * 0.44);
      ctx.translate(22, 12);
    }

    // Subtle pulsing hero aura when wearing any Tier 3 gear
    const hasT3 =
      this.equipped.weapon?.tier === 3 ||
      this.equipped.shield?.tier === 3 ||
      this.equipped.necklace?.tier === 3 ||
      this.equipped.extra?.tier === 3;
    if (hasT3) {
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5.2);
      const auraCol =
        this.equipped.weapon?.kind === 'fire_hammer'
          ? 'rgba(251, 146, 60,'
          : this.equipped.weapon?.kind === 'ice_hammer'
            ? 'rgba(125, 211, 252,'
            : this.equipped.weapon?.kind === 'steam_hammer'
              ? 'rgba(94, 234, 212,'
              : 'rgba(253, 224, 71,';
      ctx.fillStyle = `${auraCol} ${0.12 + pulse * 0.1})`;
      ctx.beginPath();
      ctx.arc(0, -72, 66 + pulse * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const scarfWave = Math.sin(this.elapsed * (this.runningForward ? 18 : 8)) * (this.runningForward ? 11 : 7);
    ctx.fillStyle = isFlash ? '#FFFFFF' : '#F97316';
    ctx.beginPath();
    ctx.moveTo(-22, -74);
    ctx.quadraticCurveTo(-56, -78 + scarfWave, -74, -46 + scarfWave);
    ctx.lineTo(-42, -52);
    ctx.lineTo(-20, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const step =
      this.runningForward
        ? Math.sin(this.heroBob * 1.4) * 14
        : this.phase === 'FIGHTING'
          ? Math.sin(this.heroBob * 2) * 8
          : 0;
    ctx.fillStyle = isFlash ? '#FFFFFF' : '#78350F';
    ctx.beginPath();
    ctx.roundRect(-26 + step, -24, 22, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(6 - step, -24, 22, 24, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFlash ? '#FFFFFF' : '#3B82F6';
    ctx.beginPath();
    ctx.roundRect(-30, -82, 60, 62, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFlash ? '#FFFFFF' : '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(-20, -74, 40, 34, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.fillRect(-30, -40, 60, 12);
    ctx.strokeRect(-30, -40, 60, 12);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-9, -43, 18, 17);
    ctx.strokeRect(-9, -43, 18, 17);

    // Tiered Necklace on hero chest (with chain/cord arc!)
    if (this.equipped.necklace) {
      const nTier = this.equipped.necklace.tier;
      ctx.save();
      if (this.equipped.necklace.golden) {
        ctx.shadowColor = '#FDE047';
        ctx.shadowBlur = 10;
      }
      ctx.strokeStyle = nTier === 1 ? '#A16236' : '#FACC15';
      ctx.lineWidth = nTier === 3 ? 4.8 : nTier === 2 ? 4 : 3.2;
      ctx.beginPath();
      ctx.moveTo(-22, -79);
      ctx.quadraticCurveTo(0, -56, 22, -79);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      if (nTier === 1) {
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(0, -61, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (nTier === 2) {
        ctx.fillStyle = '#34D399';
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(0, -72);
        ctx.lineTo(10, -61);
        ctx.lineTo(0, -49);
        ctx.lineTo(-10, -61);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Tier 3 winged royal pendant
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(-10, -63);
        ctx.lineTo(-22, -70);
        ctx.lineTo(-14, -55);
        ctx.closePath();
        ctx.moveTo(10, -63);
        ctx.lineTo(22, -70);
        ctx.lineTo(14, -55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#10B981';
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(0, -75);
        ctx.lineTo(12, -61);
        ctx.lineTo(0, -46);
        ctx.lineTo(-12, -61);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, -61, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Tiered Extra floating companion (Flame, Ice Cube, or Star Charm)
    if (this.equipped.extra) {
      const floatY = -130 + Math.sin(this.elapsed * 5) * 6;
      const ex = this.equipped.extra;
      const eTier = ex.tier;
      ctx.save();
      ctx.translate(-48, floatY);
      if (eTier === 3 || ex.golden) {
        ctx.fillStyle =
          ex.golden
            ? 'rgba(253,224,71,0.38)'
            : ex.kind === 'flame'
              ? 'rgba(251,146,60,0.32)'
              : ex.kind === 'ice_cube'
                ? 'rgba(125,211,252,0.32)'
                : 'rgba(254,240,138,0.32)';
        ctx.beginPath();
        ctx.arc(0, 0, eTier === 3 ? 20 + Math.sin(this.elapsed * 7) * 2.5 : 15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      if (ex.kind === 'flame') {
        const s = eTier === 3 ? 1.35 : eTier === 2 ? 1.15 : 0.95;
        ctx.scale(s, s);
        ctx.fillStyle = eTier >= 2 ? '#EF4444' : '#F97316';
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(13, -2, 10, 9);
        ctx.arc(0, 6, 10, 0.25, Math.PI - 0.25);
        ctx.quadraticCurveTo(-13, -2, 0, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(0, 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (ex.kind === 'ice_cube') {
        const s = eTier === 3 ? 1.32 : eTier === 2 ? 1.12 : 0.92;
        ctx.scale(s, s);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(12, -3);
        ctx.lineTo(8, 12);
        ctx.lineTo(-8, 12);
        ctx.lineTo(-12, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(5, -2);
        ctx.lineTo(0, 5);
        ctx.lineTo(-5, -2);
        ctx.closePath();
        ctx.fill();
      } else {
        if (eTier === 3) {
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.moveTo(-10, -2);
          ctx.lineTo(-24, -12);
          ctx.lineTo(-15, 6);
          ctx.closePath();
          ctx.moveTo(10, -2);
          ctx.lineTo(24, -12);
          ctx.lineTo(15, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#FACC15';
        const pts = eTier === 3 ? 8 : eTier === 2 ? 6 : 5;
        const outerR = eTier === 3 ? 15 : eTier === 2 ? 12 : 9.5;
        const innerR = outerR * 0.48;
        ctx.beginPath();
        for (let i = 0; i < pts * 2; i++) {
          const rad = i % 2 === 0 ? outerR : innerR;
          const ang = (i * Math.PI) / pts - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (eTier >= 2) {
          ctx.fillStyle = eTier === 3 ? '#FFFFFF' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(0, 0, eTier === 3 ? 4.2 : 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Tiered Shield (round T1 -> kite T2 -> winged ornate T3 + hit flash!)
    if (this.equipped.shield) {
      const sh = this.equipped.shield;
      const sTier = sh.tier;
      const shFlash = this.heroShieldFlash > 0.15;
      const shColor = shFlash
        ? '#FFFFFF'
        : sh.kind === 'mist_shield'
          ? '#2DD4BF'
          : sh.kind === 'fire_shield'
            ? '#EA580C'
            : sh.kind === 'ice_shield'
              ? '#0EA5E9'
              : sTier === 1
                ? '#94A3B8'
                : '#CBD5E1';

      ctx.save();
      if (sh.golden || shFlash) {
        ctx.shadowColor = shFlash ? '#FFFFFF' : '#FDE047';
        ctx.shadowBlur = shFlash ? 22 : 12;
      }

      if (sTier === 1) {
        ctx.fillStyle = isFlash ? '#FFFFFF' : shColor;
        ctx.beginPath();
        ctx.arc(-34, -48, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(-34, -48, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (sTier === 2) {
        ctx.fillStyle = isFlash ? '#FFFFFF' : shColor;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-36, -74);
        ctx.lineTo(-10, -66);
        ctx.lineTo(-10, -40);
        ctx.quadraticCurveTo(-20, -20, -36, -14);
        ctx.quadraticCurveTo(-52, -20, -58, -40);
        ctx.lineTo(-58, -66);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (sh.kind === 'mist_shield' && !isFlash) {
          ctx.fillStyle = 'rgba(249,115,22,0.88)';
          ctx.beginPath();
          ctx.moveTo(-36, -72);
          ctx.lineTo(-56, -64);
          ctx.lineTo(-56, -40);
          ctx.quadraticCurveTo(-50, -22, -36, -16);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // Shield gem emblem
        ctx.fillStyle = sh.kind === 'fire_shield' ? '#FDE047' : '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-35, -56);
        ctx.lineTo(-27, -46);
        ctx.lineTo(-35, -36);
        ctx.lineTo(-43, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Tier 3 winged/spiked ornate shield!
        ctx.fillStyle =
          sh.kind === 'fire_shield'
            ? '#F97316'
            : sh.kind === 'ice_shield'
              ? '#BAE6FD'
              : sh.kind === 'mist_shield'
                ? '#FB923C'
                : '#FACC15';
        ctx.beginPath();
        ctx.moveTo(-58, -66);
        ctx.lineTo(-80, -84);
        ctx.lineTo(-68, -46);
        ctx.lineTo(-58, -36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isFlash ? '#FFFFFF' : shColor;
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-36, -80);
        ctx.lineTo(-6, -70);
        ctx.lineTo(-6, -38);
        ctx.quadraticCurveTo(-18, -14, -36, -6);
        ctx.quadraticCurveTo(-56, -14, -64, -38);
        ctx.lineTo(-64, -70);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (sh.kind === 'mist_shield' && !isFlash) {
          ctx.fillStyle = 'rgba(249,115,22,0.9)';
          ctx.beginPath();
          ctx.moveTo(-36, -78);
          ctx.lineTo(-62, -68);
          ctx.lineTo(-62, -38);
          ctx.quadraticCurveTo(-54, -16, -36, -8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Ornate center crest
        ctx.fillStyle =
          sh.kind === 'fire_shield'
            ? '#FDE047'
            : sh.kind === 'ice_shield'
              ? '#FFFFFF'
              : sh.kind === 'mist_shield'
                ? '#FFFFFF'
                : '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(-35, -60);
        ctx.lineTo(-24, -46);
        ctx.lineTo(-35, -32);
        ctx.lineTo(-46, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.fillStyle = isFlash ? '#FFFFFF' : '#FDE6C4';
    ctx.beginPath();
    ctx.arc(0, -106, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FB7185';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(2, -98, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(22, -98, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6, -106, 4.5, 0, Math.PI * 2);
    ctx.arc(21, -106, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5, -108, 1.5, 0, Math.PI * 2);
    ctx.arc(20, -108, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(14, -97, 7, 0.15, Math.PI - 0.15);
    ctx.stroke();

    ctx.fillStyle = isFlash ? '#FFFFFF' : '#CBD5E1';
    ctx.beginPath();
    ctx.arc(0, -113, 33, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(-36, -117, 72, 10, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(0, -144);
    ctx.quadraticCurveTo(18, -162, 26, -146);
    ctx.quadraticCurveTo(12, -138, 0, -144);
    ctx.fill();
    ctx.stroke();

    const wTier = this.equipped.weapon?.tier ?? 1;
    const wIsGold = Boolean(this.equipped.weapon?.golden);
    let angle = this.runningForward ? -0.6 : -0.35;
    if (this.heroSwing > 0) {
      const t = 1 - this.heroSwing / 0.28;
      angle = -1.35 + t * 2.45;
      const trailColor =
        this.heroStats.weaponElement === 'moon'
          ? '#E0F2FE'
          : this.heroStats.weaponElement === 'steam'
            ? '#5EEAD4'
            : this.heroStats.weaponElement === 'fire'
              ? '#F97316'
              : this.heroStats.weaponElement === 'ice'
                ? '#38BDF8'
                : '#FFF8E7';
      ctx.save();
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = this.heroStats.weaponElement === 'moon' ? 20 : wTier === 3 ? 16 : wTier === 2 ? 12 : 9;
      ctx.globalAlpha = (1 - t) * 0.94;
      ctx.beginPath();
      ctx.arc(
        24,
        -64,
        this.heroStats.weaponElement === 'moon' ? 128 : wTier === 3 ? 108 : 92,
        -1.15,
        0.78
      );
      ctx.stroke();

      // Tier 3 / Moonblade bold double glowing trail!
      if (wTier === 3 || this.heroStats.weaponElement === 'moon') {
        ctx.strokeStyle = this.heroStats.weaponElement === 'moon' ? '#FFFFFF' : wIsGold ? '#FDE047' : '#FFFFFF';
        ctx.lineWidth = this.heroStats.weaponElement === 'moon' ? 9 : 7;
        ctx.globalAlpha = (1 - t) * 0.92;
        ctx.beginPath();
        ctx.arc(24, -64, this.heroStats.weaponElement === 'moon' ? 108 : 92, -1.0, 0.65);
        ctx.stroke();
        ctx.strokeStyle = trailColor;
        ctx.lineWidth = 6;
        ctx.globalAlpha = (1 - t) * 0.55;
        ctx.beginPath();
        ctx.arc(24, -64, 122, -0.95, 0.55);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(22, -62);
    ctx.rotate(angle);
    if (this.equipped.weapon?.kind === 'moonblade') {
      // Curved silver Moonblade sword with crescent moon guard & glow!
      ctx.shadowColor = '#BAE6FD';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#1E3A5F';
      ctx.beginPath();
      ctx.roundRect(-6, -24, 12, 34, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(0, 12, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crescent moon crossguard
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(-26, -26);
      ctx.quadraticCurveTo(0, -14, 26, -26);
      ctx.quadraticCurveTo(0, -34, -26, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sweeping curved silver blade
      ctx.fillStyle = isFlash ? '#FFFFFF' : '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(-10, -28);
      ctx.quadraticCurveTo(-18, -86, 18, -132);
      ctx.quadraticCurveTo(22, -74, 12, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-3, -34);
      ctx.quadraticCurveTo(-8, -80, 14, -120);
      ctx.quadraticCurveTo(10, -78, 5, -34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    }

    if (wIsGold) {
      ctx.shadowColor = '#FDE047';
      ctx.shadowBlur = 14;
    }
    const wColor =
      this.equipped.weapon?.kind === 'steam_hammer'
        ? '#CBD5E1'
        : this.equipped.weapon?.kind === 'fire_hammer'
          ? '#DC2626'
          : this.equipped.weapon?.kind === 'ice_hammer'
            ? '#38BDF8'
            : wTier === 1
              ? '#94A3B8'
              : '#F8FAFC';

    const handleH = wTier === 3 ? 88 : wTier === 2 ? 80 : 68;
    ctx.fillStyle = '#8C5A32';
    ctx.beginPath();
    ctx.roundRect(-5, -handleH + 10, 10, handleH, 4);
    ctx.fill();
    ctx.stroke();

    if (this.equipped.weapon) {
      const headW = wTier === 3 ? 64 : wTier === 2 ? 54 : 42;
      const headH = wTier === 3 ? 38 : wTier === 2 ? 32 : 24;
      const headY = -handleH - headH * 0.35;

      // Growing layered fire flames, jagged crystals, or steam puffs behind hammer head!
      if (this.equipped.weapon.kind === 'fire_hammer') {
        const fh = wTier === 3 ? 38 : wTier === 2 ? 25 : 15;
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.moveTo(-headW * 0.42, headY);
        ctx.quadraticCurveTo(-headW * 0.2, headY - fh * 0.9, -headW * 0.1, headY - fh * 0.55);
        ctx.quadraticCurveTo(0, headY - fh * 1.15, headW * 0.16, headY - fh * 0.62);
        ctx.quadraticCurveTo(headW * 0.34, headY - fh * 0.9, headW * 0.42, headY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.moveTo(-headW * 0.2, headY);
        ctx.quadraticCurveTo(0, headY - fh * 0.78, headW * 0.2, headY);
        ctx.closePath();
        ctx.fill();
      } else if (this.equipped.weapon.kind === 'ice_hammer') {
        ctx.fillStyle = '#BAE6FD';
        ctx.beginPath();
        const ch = wTier === 3 ? 38 : wTier === 2 ? 24 : 13;
        ctx.moveTo(-headW * 0.36, headY);
        ctx.lineTo(-headW * 0.16, headY - ch);
        ctx.lineTo(0, headY - ch * 0.45);
        ctx.lineTo(headW * 0.16, headY - ch * 0.92);
        ctx.lineTo(headW * 0.38, headY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (this.equipped.weapon.kind === 'steam_hammer') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, headY - (wTier === 3 ? 16 : 11), wTier === 3 ? 12 : 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (wTier >= 2) {
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.arc(14, headY - (wTier === 3 ? 12 : 8), wTier === 3 ? 9 : 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (wTier === 3) {
          ctx.fillStyle = '#CCFBF1';
          ctx.beginPath();
          ctx.arc(-14, headY - 12, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Tier 3 side spikes!
      if (wTier === 3) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(-headW / 2 - 14, headY + headH / 2);
        ctx.lineTo(-headW / 2, headY + 4);
        ctx.lineTo(-headW / 2, headY + headH - 4);
        ctx.closePath();
        ctx.moveTo(headW / 2 + 14, headY + headH / 2);
        ctx.lineTo(headW / 2, headY + 4);
        ctx.lineTo(headW / 2, headY + headH - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = isFlash ? '#FFFFFF' : wColor;
      ctx.strokeStyle = wTier >= 2 ? '#FACC15' : INK;
      ctx.lineWidth = wTier === 3 ? 5 : 4.2;
      ctx.beginPath();
      ctx.roundRect(-headW / 2, headY, headW, headH, 7);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      if (this.equipped.weapon.kind === 'steam_hammer') {
        ctx.fillStyle = '#F97316';
        ctx.fillRect(-headW / 2 + 5, headY + 5, headW / 2 - 5, headH - 10);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(0, headY + 5, headW / 2 - 5, headH - 10);
      } else if (wTier >= 2) {
        ctx.fillStyle = this.equipped.weapon.kind === 'fire_hammer' ? '#FDE047' : this.equipped.weapon.kind === 'ice_hammer' ? '#FFFFFF' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(0, headY + headH / 2, wTier === 3 ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.restore();
  }

  private renderSkeleton(ctx: CanvasRenderingContext2D, actor: EnemyActor, isActive: boolean): void {
    const skel = actor.state;
    const x = actor.x;
    const INK = this.theme.outline;
    const bossScale = skel.isBoss ? 1.32 : 1;
    const bob = Math.sin(actor.bobPhase) * (skel.isBoss ? 3.5 : 4.5);
    const isFlash = isActive && actor.hitFlash > 0.25;
    const el = skel.element;
    const boneColor = isFlash
      ? '#FFFFFF'
      : el === 'fire'
        ? '#FCA5A5'
        : el === 'ice'
          ? '#BAE6FD'
          : '#F8FAFC';
    const accentColor = el === 'fire' ? '#EF4444' : el === 'ice' ? '#0EA5E9' : '#CBD5E1';

    ctx.fillStyle = 'rgba(22, 11, 33, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 6, 46 * bossScale, 12 * bossScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, GROUND_Y + bob);
    ctx.scale((isActive ? actor.squashX : 1) * bossScale, (isActive ? actor.squashY : 1) * bossScale);

    // Bright warning glow aura before a HEAVY HIT!
    if (isActive && actor.telegraphing) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 22);
      ctx.save();
      ctx.fillStyle = `rgba(253, 224, 71, ${0.28 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.arc(0, -82, 74 + pulse * 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pulse > 0.5 ? '#EF4444' : '#FDE047';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -82, 68 + pulse * 12, 0, Math.PI * 2);
      ctx.stroke();
      // Floating exclamation marker
      ctx.font = '900 44px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.strokeText('!', 0, -172 - pulse * 8);
      ctx.fillStyle = '#FDE047';
      ctx.fillText('!', 0, -172 - pulse * 8);
      ctx.restore();
    }

    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const step = isActive && this.phase === 'FIGHTING' ? Math.sin(actor.bobPhase * 2) * 8 : 0;
    ctx.fillStyle = boneColor;
    ctx.beginPath();
    ctx.roundRect(-22 - step, -32, 12, 32, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(10 + step, -32, 12, 32, 5);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-26, -86, 52, 56, 14);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-16, -68);
    ctx.lineTo(16, -68);
    ctx.moveTo(-18, -54);
    ctx.lineTo(18, -54);
    ctx.moveTo(-12, -40);
    ctx.lineTo(12, -40);
    ctx.stroke();
    ctx.lineWidth = 4.5;

    if (el === 'fire') {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-26, -80);
      ctx.lineTo(-42, -104);
      ctx.lineTo(-12, -88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(26, -80);
      ctx.lineTo(42, -104);
      ctx.lineTo(12, -88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (el === 'ice') {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(-26, -78);
      ctx.lineTo(-46, -98);
      ctx.lineTo(-14, -88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(26, -78);
      ctx.lineTo(46, -98);
      ctx.lineTo(14, -88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = boneColor;
    ctx.beginPath();
    ctx.arc(0, -114, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-22, -96, 36, 20, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(-15, -114, 9, 10, -0.1, 0, Math.PI * 2);
    ctx.ellipse(6, -114, 8, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = el === 'fire' ? '#FDE047' : el === 'ice' ? '#7DD3FC' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-17, -113, 3.5, 0, Math.PI * 2);
    ctx.arc(4, -113, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-6, -101, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, -86);
    ctx.lineTo(8, -86);
    ctx.moveTo(-10, -90);
    ctx.lineTo(-10, -82);
    ctx.moveTo(-1, -90);
    ctx.lineTo(-1, -82);
    ctx.stroke();

    if (skel.isBoss) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-22, -142);
      ctx.lineTo(-26, -172);
      ctx.lineTo(-10, -156);
      ctx.lineTo(0, -178);
      ctx.lineTo(10, -156);
      ctx.lineTo(26, -172);
      ctx.lineTo(22, -142);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -151, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (el === 'fire') {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-16, -144);
      ctx.quadraticCurveTo(-8, -172, 2, -150);
      ctx.quadraticCurveTo(14, -170, 20, -140);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (el === 'ice') {
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(-18, -142);
      ctx.lineTo(-10, -168);
      ctx.lineTo(0, -146);
      ctx.lineTo(12, -170);
      ctx.lineTo(20, -140);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    let angle = 0.38;
    if (isActive && actor.telegraphing) {
      angle = 1.62 + Math.sin(this.elapsed * 26) * 0.08;
    } else if (isActive && actor.swing > 0) {
      const t = 1 - actor.swing / 0.34;
      angle = 1.3 - t * 2.3;
    }
    ctx.save();
    ctx.translate(-26, -62);
    ctx.rotate(angle);
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(-5, -56, 10, 66, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(-16, -82, 32, 30, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 8 * alpha + 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderBones(ctx: CanvasRenderingContext2D): void {
    const INK = this.theme.outline;
    for (const b of this.bones) {
      const alpha = Math.max(0, Math.min(1, (b.life / b.maxLife) * 1.4));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.scale(b.scale, b.scale);
      ctx.fillStyle = b.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;

      if (b.kind === 'skull') {
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(-6, -2, 3.8, 0, Math.PI * 2);
        ctx.arc(6, -2, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'bone') {
        ctx.beginPath();
        ctx.roundRect(-16, -4.5, 32, 9, 4);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-15, -5, 4.5, 0, Math.PI * 2);
        ctx.arc(-15, 5, 4.5, 0, Math.PI * 2);
        ctx.arc(15, -5, 4.5, 0, Math.PI * 2);
        ctx.arc(15, 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 4, 14, Math.PI, Math.PI * 1.85);
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = b.color;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    const INK = this.theme.outline;
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      const s = p.size * (p.shape === 'steam' ? 0.9 + (1 - alpha) * 1.1 : 0.45 + 0.55 * alpha);
      if (p.shape === 'flame') {
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.25);
        ctx.quadraticCurveTo(s, -s * 0.2, 0, s);
        ctx.quadraticCurveTo(-s, -s * 0.2, 0, -s * 1.25);
        ctx.fill();
        if (p.outline) ctx.stroke();
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.4);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, s * 1.4);
        ctx.lineTo(-s * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        if (p.outline) ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
        if (p.outline) ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    const INK = this.theme.outline;
    ctx.save();
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(30 * t.scale)}px "Fredoka", sans-serif`;
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
