import { THEME } from '../config/constants.js';

const SECTOR_BLUEPRINTS = [
  {
    id: 1,
    code: '01 // FIRST DIMENSION',
    name: 'First Dimension',
    difficulty: 'TUTORIAL',
    accent: '#00f0ff',
    spawn: { x: 90, y: 520 },
    portal: { x: 1164, y: 234, width: 44, height: 76 },
    platforms: [
      { id: 'l1-start', x: 40, y: 580, width: 280, height: 32, type: 'solid' },
      // Simple two-step jumping sequence
      { id: 'l1-step-1', x: 370, y: 520, width: 140, height: 24, type: 'solid' },
      { id: 'l1-step-2', x: 550, y: 460, width: 140, height: 24, type: 'solid' },
      // Static obstacle on Step 2
      { id: 'l1-obs-1', x: 615, y: 416, width: 28, height: 44, type: 'solid' },
      // Mid deck after Platform Creation Opportunity #1
      { id: 'l1-mid', x: 880, y: 420, width: 130, height: 24, type: 'solid' },
      // Goal deck after Platform Creation Opportunity #2
      { id: 'l1-goal', x: 1120, y: 310, width: 130, height: 26, type: 'solid' },
    ],
    hazards: [
      // Gentle static spikes on the far edge of Step 1 to introduce hazards safely
      { id: 'l1-spikes-1', x: 468, y: 506, width: 38, height: 14, type: 'static_spikes', active: true },
    ],
    placementIndicators: [
      { x: 735, y: 448, width: 104, height: 16, label: '[E] CREATE' },
      { x: 1018, y: 365, width: 104, height: 16, label: '[E] STEP UP' },
    ],
    tutorialHints: [
      { x: 180, y: 505, text: 'MOVE: [A][D] / ARROWS   |   JUMP: [W] / [SPACE]' },
      { x: 620, y: 372, text: 'HOP OVER STATIC OBSTACLES' },
      { x: 787, y: 402, text: 'PRESS [E] TO CREATE A ONE-TIME PLATFORM' },
      { x: 1068, y: 215, text: 'PLATFORMS VANISH AFTER 1 LANDING — REACH THE PORTAL' },
    ],
  },
  {
    id: 2,
    code: '02 // SHATTERED CORRIDOR',
    name: 'Shattered Corridor',
    difficulty: 'MODERATE',
    accent: '#b026ff',
    spawn: { x: 64, y: 510 },
    timeLimit: 45,
    portals: [
      { id: 'portal-upper', x: 1170, y: 154, width: 44, height: 76, label: 'UPPER RIFT' },
      { id: 'portal-lower', x: 1170, y: 474, width: 44, height: 76, label: 'LOWER RIFT' },
    ],
    checkpoints: [
      { id: 'cp-1', x: 618, y: 372, width: 28, height: 48, spawn: { x: 614, y: 368 } },
    ],
    platforms: [
      // Narrow starting ledge
      { id: 'l2-start', x: 40, y: 570, width: 110, height: 28, type: 'solid' },
      // Narrow landing platforms with wide gaps
      { id: 'l2-n1', x: 330, y: 510, width: 76, height: 20, type: 'solid' },
      // Floating obstacle 1 above gap
      { id: 'l2-float-1', x: 470, y: 360, width: 36, height: 68, type: 'solid' },
      // Checkpoint deck
      { id: 'l2-cp', x: 590, y: 420, width: 84, height: 22, type: 'solid' },
      // Floating obstacle 2
      { id: 'l2-float-2', x: 820, y: 320, width: 36, height: 74, type: 'solid' },
      // Upper route narrow ledge + goal
      { id: 'l2-up-1', x: 920, y: 270, width: 74, height: 20, type: 'unstable' },
      { id: 'l2-goal-up', x: 1140, y: 230, width: 100, height: 24, type: 'solid' },
      // Lower route narrow ledge + goal
      { id: 'l2-low-1', x: 920, y: 520, width: 74, height: 20, type: 'solid' },
      { id: 'l2-goal-low', x: 1140, y: 550, width: 100, height: 24, type: 'solid' },
    ],
    hazards: [
      // Moving vertical laser guarding the first wide chasm
      { id: 'l2-laser-1', x: 245, y: 360, width: 10, height: 110, type: 'moving_laser', axis: 'y', min: 320, max: 520, speed: 135, active: true },
      // Cycling electric energy barrier with telegraph warning
      { id: 'l2-elec-1', x: 525, y: 330, width: 14, height: 110, type: 'electric_barrier', cycleDuration: 3.0, activeDuration: 1.4, warningDuration: 0.65, active: true },
      // Moving horizontal laser patrolling between checkpoint and split routes
      { id: 'l2-laser-2', x: 710, y: 445, width: 90, height: 10, type: 'moving_laser', axis: 'x', min: 690, max: 830, speed: 155, active: true },
      // Rotating energy blade near upper route
      { id: 'l2-blade-1', x: 1045, y: 235, width: 36, height: 36, type: 'rotating_blade', spinSpeed: 5.0, active: true },
    ],
  },
  {
    id: 3,
    code: '03 // GRAVITY ABYSS',
    name: 'Gravity Abyss',
    difficulty: 'HARD',
    accent: '#38bdf8',
    spawn: { x: 64, y: 550 },
    backgroundEffect: 'gravity_abyss',
    portals: [
      {
        id: 'l3-portal',
        x: 1164,
        y: 200,
        baseY: 200,
        width: 44,
        height: 76,
        oscillate: { axis: 'y', amplitude: 52, speed: 1.9 },
      },
    ],
    checkpoints: [
      { id: 'cp-l3', x: 586, y: 342, width: 28, height: 48, spawn: { x: 582, y: 338 } },
    ],
    platforms: [
      // Deep starting ledge
      { id: 'l3-start', x: 40, y: 610, width: 110, height: 26, type: 'solid' },
      // Staggered floating platforms at different heights
      { id: 'l3-f1', x: 290, y: 510, width: 76, height: 20, type: 'unstable' },
      { id: 'l3-f2', x: 440, y: 430, width: 72, height: 20, type: 'solid' },
      // Mid-ascent checkpoint deck
      { id: 'l3-cp', x: 560, y: 390, width: 82, height: 22, type: 'solid' },
      // High precision floating platforms
      { id: 'l3-f3', x: 790, y: 290, width: 68, height: 20, type: 'unstable' },
      { id: 'l3-f4', x: 960, y: 220, width: 68, height: 20, type: 'solid' },
    ],
    hazards: [
      // Moving energy barriers
      { id: 'l3-barrier-1', x: 385, y: 330, width: 10, height: 110, type: 'moving_laser', axis: 'y', min: 270, max: 460, speed: 145, active: true },
      { id: 'l3-barrier-2', x: 880, y: 170, width: 10, height: 120, type: 'moving_laser', axis: 'y', min: 130, max: 320, speed: 165, active: true },
      // Moving obstacle platform
      { id: 'l3-mov-obs', x: 660, y: 330, width: 64, height: 18, type: 'moving_obstacle', axis: 'x', min: 635, max: 745, speed: 95, active: true },
      // Falling energy blocks with top warning indicators
      { id: 'l3-fall-1', x: 220, y: -40, spawnY: -40, width: 22, height: 24, type: 'falling_block', speed: 230, active: true },
      { id: 'l3-fall-2', x: 700, y: -220, spawnY: -40, width: 22, height: 24, type: 'falling_block', speed: 265, active: true },
      { id: 'l3-fall-3', x: 1070, y: -120, spawnY: -40, width: 22, height: 24, type: 'falling_block', speed: 250, active: true },
    ],
  },
  {
    id: 4,
    code: '04 // LASER MAZE',
    name: 'Laser Maze',
    difficulty: 'EXPERT',
    accent: '#ff2a85',
    spawn: { x: 60, y: 520 },
    atmosphere: 'laser_maze',
    portals: [{ id: 'l4-portal', x: 1170, y: 294, width: 44, height: 76 }],
    checkpoints: [
      { id: 'cp-l4', x: 602, y: 372, width: 28, height: 48, spawn: { x: 598, y: 368 } },
    ],
    platforms: [
      { id: 'l4-start', x: 40, y: 580, width: 96, height: 24, type: 'solid' },
      // Upper route narrow ledges
      { id: 'l4-up-1', x: 250, y: 450, width: 68, height: 18, type: 'solid' },
      { id: 'l4-up-2', x: 430, y: 360, width: 64, height: 18, type: 'unstable' },
      // Lower route narrow ledges
      { id: 'l4-low-1', x: 270, y: 590, width: 68, height: 18, type: 'solid' },
      { id: 'l4-low-2', x: 450, y: 530, width: 68, height: 18, type: 'solid' },
      // Central checkpoint hub
      { id: 'l4-cp', x: 580, y: 420, width: 74, height: 22, type: 'solid' },
      // Final maze approach
      { id: 'l4-end-1', x: 800, y: 380, width: 64, height: 18, type: 'unstable' },
      { id: 'l4-end-2', x: 980, y: 370, width: 64, height: 18, type: 'solid' },
      { id: 'l4-goal', x: 1140, y: 370, width: 100, height: 24, type: 'solid' },
    ],
    hazards: [
      // Horizontal & vertical moving lasers
      { id: 'l4-mov-v1', x: 195, y: 320, width: 10, height: 115, type: 'moving_laser', axis: 'y', min: 280, max: 520, speed: 145, active: true },
      { id: 'l4-mov-h1', x: 350, y: 475, width: 95, height: 10, type: 'moving_laser', axis: 'x', min: 310, max: 460, speed: 150, active: true },
      // Timed laser activation cycles
      { id: 'l4-time-1', x: 535, y: 270, width: 10, height: 150, type: 'timed_laser', cycleDuration: 2.8, activeDuration: 1.3, warningDuration: 0.65, phaseOffset: 0, active: true },
      { id: 'l4-time-2', x: 730, y: 290, width: 10, height: 160, type: 'timed_laser', cycleDuration: 2.8, activeDuration: 1.3, warningDuration: 0.65, phaseOffset: 1.4, active: true },
      // Final portal section laser guard
      { id: 'l4-final-v', x: 1090, y: 260, width: 10, height: 110, type: 'moving_laser', axis: 'y', min: 210, max: 390, speed: 165, active: true },
      { id: 'l4-final-t', x: 905, y: 260, width: 10, height: 140, type: 'timed_laser', cycleDuration: 2.5, activeDuration: 1.2, warningDuration: 0.6, phaseOffset: 0.6, active: true },
    ],
  },
  {
    id: 5,
    code: '05 // THE FINAL COLLAPSE',
    name: 'The Final Collapse',
    difficulty: 'EXTREME',
    accent: '#ff3355',
    spawn: { x: 56, y: 530 },
    timeLimit: 35,
    maxEnergy: 60,
    atmosphere: 'laser_maze',
    backgroundEffect: 'final_collapse',
    portals: [{ id: 'l5-portal', x: 1176, y: 174, width: 44, height: 76 }],
    checkpoints: [
      { id: 'cp-l5', x: 608, y: 342, width: 28, height: 48, spawn: { x: 604, y: 338 } },
    ],
    platforms: [
      { id: 'l5-start', x: 40, y: 590, width: 84, height: 24, type: 'solid' },
      // Precision sequence 1
      { id: 'l5-p1', x: 255, y: 520, width: 64, height: 18, type: 'unstable' },
      { id: 'l5-obs-1', x: 385, y: 420, width: 30, height: 64, type: 'solid' },
      { id: 'l5-p2', x: 445, y: 450, width: 62, height: 18, type: 'solid' },
      // Mid checkpoint
      { id: 'l5-cp', x: 585, y: 390, width: 72, height: 20, type: 'solid' },
      // Precision sequence 2 + final portal escape
      { id: 'l5-p3', x: 800, y: 330, width: 62, height: 18, type: 'unstable' },
      { id: 'l5-obs-2', x: 930, y: 210, width: 28, height: 60, type: 'solid' },
      { id: 'l5-p4', x: 980, y: 260, width: 60, height: 18, type: 'solid' },
      { id: 'l5-goal', x: 1150, y: 250, width: 92, height: 24, type: 'solid' },
    ],
    hazards: [
      // Rapidly moving laser barriers
      { id: 'l5-laser-1', x: 185, y: 350, width: 10, height: 120, type: 'moving_laser', axis: 'y', min: 290, max: 540, speed: 205, active: true },
      { id: 'l5-laser-2', x: 695, y: 250, width: 10, height: 120, type: 'moving_laser', axis: 'y', min: 190, max: 400, speed: 215, active: true },
      { id: 'l5-laser-3', x: 1095, y: 150, width: 10, height: 110, type: 'moving_laser', axis: 'y', min: 120, max: 290, speed: 220, active: true },
      // Falling energy blocks
      { id: 'l5-fall-1', x: 330, y: -40, spawnY: -40, width: 22, height: 24, type: 'falling_block', speed: 270, active: true },
      { id: 'l5-fall-2', x: 875, y: -200, spawnY: -40, width: 22, height: 24, type: 'falling_block', speed: 285, active: true },
      // Timed laser gate before final portal
      { id: 'l5-timed-1', x: 1055, y: 140, width: 10, height: 140, type: 'timed_laser', cycleDuration: 2.2, activeDuration: 1.05, warningDuration: 0.55, phaseOffset: 0.4, active: true },
    ],
  },
];

/**
 * LevelManager stores sector blueprints, feeds platform/hazard managers,
 * and renders the sector's exit rift portal.
 */
export class LevelManager {
  constructor() {
    this.levels = SECTOR_BLUEPRINTS;
    this.currentIndex = 0;
  }

  getCurrentLevel() {
    return this.levels[this.currentIndex];
  }

  getLevelNumber() {
    return this.currentIndex + 1;
  }

  hasNextLevel() {
    return this.currentIndex + 1 < this.levels.length;
  }

  loadLevel(index, { platformManager, hazardManager, player }) {
    const safeIndex = ((index % this.levels.length) + this.levels.length) % this.levels.length;
    this.currentIndex = safeIndex;
    const level = this.getCurrentLevel();

    platformManager.load(level.platforms, { maxEnergy: level.maxEnergy });
    hazardManager.load(level.hazards);
    player.reset(level.spawn);

    return level;
  }

  getPortals() {
    const level = this.getCurrentLevel();
    if (!level) return [];
    if (Array.isArray(level.portals)) return level.portals;
    return level.portal ? [level.portal] : [];
  }

  getCheckpoints() {
    return this.getCurrentLevel()?.checkpoints ?? [];
  }

  update(elapsedTime = 0) {
    for (const portal of this.getPortals()) {
      if (portal.oscillate && typeof portal.baseY === 'number') {
        portal.y =
          portal.baseY +
          Math.sin(elapsedTime * portal.oscillate.speed) * portal.oscillate.amplitude;
      }
    }
  }

  renderPortal(ctx, elapsedTime = 0) {
    const level = this.getCurrentLevel();
    this._renderLevelBackgroundEffect(ctx, level, elapsedTime);
    this._renderTutorialOverlays(ctx, level, elapsedTime);
    this._renderCheckpoints(ctx, level, elapsedTime);

    const portals = this.getPortals();
    for (const portal of portals) {
      const cx = portal.x + portal.width / 2;
      const cy = portal.y + portal.height / 2;
      const pulse = 0.8 + 0.2 * Math.sin(elapsedTime * 4);

      ctx.save();

      ctx.shadowBlur = 18;
      ctx.shadowColor = THEME.purpleGlow;
      ctx.strokeStyle = THEME.purple;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, (portal.width / 2) * pulse, (portal.height / 2) * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowColor = THEME.cyanGlow;
      ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
      ctx.strokeStyle = THEME.cyan;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, portal.width * 0.3, portal.height * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  _renderCheckpoints(ctx, level, elapsedTime = 0) {
    const cps = level?.checkpoints ?? [];
    for (const cp of cps) {
      const active = Boolean(cp.activated);
      const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 5);

      ctx.save();
      ctx.strokeStyle = active ? THEME.cyan : THEME.purple;
      ctx.lineWidth = 2;
      ctx.shadowBlur = active ? 14 : 8;
      ctx.shadowColor = active ? THEME.cyanGlow : THEME.purpleGlow;

      // Beacon pole
      ctx.beginPath();
      ctx.moveTo(cp.x + cp.width / 2, cp.y + cp.height);
      ctx.lineTo(cp.x + cp.width / 2, cp.y + 8);
      ctx.stroke();

      // Glowing diamond core
      ctx.fillStyle = active
        ? `rgba(0, 240, 255, ${pulse.toFixed(2)})`
        : 'rgba(176, 38, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(cp.x + cp.width / 2, cp.y);
      ctx.lineTo(cp.x + cp.width / 2 + 8, cp.y + 10);
      ctx.lineTo(cp.x + cp.width / 2, cp.y + 20);
      ctx.lineTo(cp.x + cp.width / 2 - 8, cp.y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _renderTutorialOverlays(ctx, level, elapsedTime = 0) {
    if (!level) return;

    // Clear platform placement indicators
    if (Array.isArray(level.placementIndicators)) {
      const pulse = 0.45 + 0.35 * Math.sin(elapsedTime * 4);
      for (const ind of level.placementIndicators) {
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = THEME.cyan;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.shadowBlur = 10;
        ctx.shadowColor = THEME.cyanGlow;
        ctx.strokeRect(ind.x, ind.y, ind.width, ind.height);

        ctx.setLineDash([]);
        ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = THEME.cyan;
        ctx.textAlign = 'center';
        ctx.fillText(ind.label, ind.x + ind.width / 2, ind.y + ind.height + 14);
        ctx.restore();
      }
    }

    // Contextual tutorial instructions
    if (Array.isArray(level.tutorialHints)) {
      ctx.save();
      ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      for (const hint of level.tutorialHints) {
        ctx.fillStyle = 'rgba(10, 8, 28, 0.72)';
        const textW = ctx.measureText(hint.text).width + 18;
        ctx.fillRect(hint.x - textW / 2, hint.y - 16, textW, 22);

        ctx.strokeStyle = 'rgba(176, 38, 255, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(hint.x - textW / 2, hint.y - 16, textW, 22);

        ctx.fillStyle = THEME.textLight;
        ctx.fillText(hint.text, hint.x, hint.y - 1);
      }
      ctx.restore();
    }
  }

  _renderLevelBackgroundEffect(ctx, level, elapsedTime = 0) {
    if (level?.backgroundEffect === 'final_collapse') {
      ctx.save();
      // Pulsing crimson/magenta dimensional fracture vignette
      const pulse = 0.08 + 0.07 * Math.sin(elapsedTime * 5.5);
      ctx.fillStyle = `rgba(255, 42, 133, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 0, 1280, 720);

      // Falling collapse debris sparks
      for (let i = 0; i < 16; i++) {
        const x = (i * 83 + Math.sin(elapsedTime * 0.8 + i) * 18) % 1280;
        const y = (elapsedTime * (120 + (i % 4) * 35) + i * 65) % 740;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 42, 133, 0.55)' : 'rgba(176, 38, 255, 0.55)';
        ctx.fillRect(x, y, 2.5, 8);
      }
      ctx.restore();
      return;
    }

    if (level?.backgroundEffect !== 'gravity_abyss') return;

    ctx.save();
    for (let i = 0; i < 10; i++) {
      const x = 90 + i * 120;
      const y = 720 - ((elapsedTime * (55 + (i % 3) * 20) + i * 90) % 780);
      const grad = ctx.createLinearGradient(x, y, x, y + 90);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0)');
      grad.addColorStop(0.5, 'rgba(176, 38, 255, 0.16)');
      grad.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 90);
      ctx.stroke();
    }
    ctx.restore();
  }
}
