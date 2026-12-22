import { THEME } from '../config/constants.js';

const SECTOR_BLUEPRINTS = [
  {
    id: 1,
    code: '01 // VOID GATE',
    name: 'Void Gate',
    spawn: { x: 96, y: 520 },
    portal: { x: 1136, y: 244, width: 44, height: 76 },
    platforms: [
      { id: 'floor-start', x: 40, y: 600, width: 380, height: 32, type: 'solid' },
      { id: 'step-1', x: 460, y: 530, width: 200, height: 24, type: 'solid' },
      { id: 'step-2', x: 700, y: 450, width: 190, height: 24, type: 'unstable' },
      { id: 'step-3', x: 920, y: 370, width: 150, height: 24, type: 'solid' },
      { id: 'goal-deck', x: 1060, y: 320, width: 180, height: 26, type: 'solid' },
    ],
    hazards: [
      { id: 'rift-1', x: 520, y: 514, width: 70, height: 16, type: 'void_rift', active: true },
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
    const portal = this.getCurrentLevel()?.portal;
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
}
