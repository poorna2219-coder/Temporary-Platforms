import { THEME } from '../config/constants.js';

const SECTOR_BLUEPRINTS = [
  {
    id: 1,
    code: '01 // FIRST DIMENSION',
    name: 'First Dimension',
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
    hazards: [],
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
    code: '02 // FRACTURED CORE',
    name: 'Fractured Core',
    spawn: { x: 80, y: 520 },
    portal: { x: 1140, y: 204, width: 44, height: 76 },
    platforms: [
      { id: 's2-start', x: 40, y: 600, width: 260, height: 32, type: 'solid' },
      { id: 's2-mid-1', x: 360, y: 520, width: 170, height: 22, type: 'unstable' },
      { id: 's2-mid-2', x: 590, y: 440, width: 170, height: 22, type: 'solid' },
      { id: 's2-mid-3', x: 820, y: 360, width: 170, height: 22, type: 'unstable' },
      { id: 's2-goal', x: 1050, y: 280, width: 190, height: 26, type: 'solid' },
    ],
    hazards: [
      { id: 's2-rift-1', x: 645, y: 424, width: 60, height: 16, type: 'void_rift', active: true },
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

    platformManager.load(level.platforms);
    hazardManager.load(level.hazards);
    player.reset(level.spawn);

    return level;
  }

  renderPortal(ctx, elapsedTime = 0) {
    const level = this.getCurrentLevel();
    this._renderTutorialOverlays(ctx, level, elapsedTime);

    const portal = level?.portal;
    if (!portal) return;

    const cx = portal.x + portal.width / 2;
    const cy = portal.y + portal.height / 2;
    const pulse = 0.8 + 0.2 * Math.sin(elapsedTime * 4);

    ctx.save();

    // Outer purple dimensional ring
    ctx.shadowBlur = 18;
    ctx.shadowColor = THEME.purpleGlow;
    ctx.strokeStyle = THEME.purple;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, (portal.width / 2) * pulse, (portal.height / 2) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner cyan core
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
}
