import { GAME_STATES, THEME } from '../config/constants.js';

/**
 * UIManager synchronizes DOM overlays and HUD readouts with GameStateManager,
 * and draws lightweight engine telemetry on the 2D canvas.
 */
export class UIManager {
  constructor(actions = {}) {
    this.actions = actions;

    this.hudBar = document.getElementById('hud-bar');
    this.hudSector = document.getElementById('hud-sector');
    this.hudState = document.getElementById('hud-state');
    this.hudStability = document.getElementById('hud-stability');

    this.levelCompleteMeta = document.getElementById('level-complete-meta');
    this.gameOverMeta = document.getElementById('game-over-meta');

    this.screens = {
      [GAME_STATES.MAIN_MENU]: document.getElementById('screen-main-menu'),
      [GAME_STATES.PAUSED]: document.getElementById('screen-paused'),
      [GAME_STATES.LEVEL_COMPLETE]: document.getElementById('screen-level-complete'),
      [GAME_STATES.GAME_OVER]: document.getElementById('screen-game-over'),
    };

    this._boundClicks = [];
    this._bindButtons();
  }

  _bindButton(id, handler) {
    const el = document.getElementById(id);
    if (!el || typeof handler !== 'function') return;
    el.addEventListener('click', handler);
    this._boundClicks.push({ el, handler });
  }

  _bindButtons() {
    this._bindButton('btn-start', () => this.actions.onStart?.());
    this._bindButton('btn-pause-hud', () => this.actions.onTogglePause?.());
    this._bindButton('btn-resume', () => this.actions.onResume?.());
    this._bindButton('btn-restart-pause', () => this.actions.onRestart?.());
    this._bindButton('btn-menu-pause', () => this.actions.onMainMenu?.());
    this._bindButton('btn-next-level', () => this.actions.onNextLevel?.());
    this._bindButton('btn-menu-complete', () => this.actions.onMainMenu?.());
    this._bindButton('btn-retry', () => this.actions.onRestart?.());
    this._bindButton('btn-menu-gameover', () => this.actions.onMainMenu?.());
  }

  syncState(state, metadata = {}) {
    // Toggle modal overlays
    for (const [screenState, element] of Object.entries(this.screens)) {
      if (!element) continue;
      element.classList.toggle('active', screenState === state);
    }

    // Show HUD bar when inside a sector
    const showHud = state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED;
    if (this.hudBar) {
      this.hudBar.classList.toggle('hidden', !showHud);
    }

    if (this.hudState) {
      this.hudState.textContent = state;
    }

    if (metadata.sectorCode && this.hudSector) {
      this.hudSector.textContent = metadata.sectorCode;
    }

    if (state === GAME_STATES.LEVEL_COMPLETE && this.levelCompleteMeta) {
      const label = metadata.sectorCode || 'Sector';
      this.levelCompleteMeta.textContent = `${label} stabilized. Ready for next dimensional jump.`;
    }

    if (state === GAME_STATES.GAME_OVER && this.gameOverMeta) {
      this.gameOverMeta.textContent =
        metadata.reason || 'Dimensional collapse terminated the run.';
    }
  }

  updateHud({ sectorCode, state, stability }) {
    if (sectorCode && this.hudSector) {
      this.hudSector.textContent = sectorCode;
    }
    if (state && this.hudState) {
      this.hudState.textContent = state;
    }
    if (typeof stability === 'number' && this.hudStability) {
      this.hudStability.textContent = `${Math.max(0, Math.round(stability))}%`;
    }
  }

  /**
   * Render subtle canvas-space telemetry in the bottom corner for foundation diagnostics.
   */
  renderCanvasTelemetry(ctx, { fps, dt, player, state }) {
    if (state === GAME_STATES.MAIN_MENU) return;

    ctx.save();
    ctx.font = '11px "Cascadia Code", Consolas, monospace';
    ctx.fillStyle = THEME.textMuted;
    ctx.textBaseline = 'bottom';

    const px = Math.round(player.x);
    const py = Math.round(player.y);
    const ms = (dt * 1000).toFixed(1);
    const text = `POS (${px}, ${py})  |  DT ${ms}ms  |  ${Math.round(fps)} FPS`;

    ctx.fillText(text, 18, 704);
    ctx.restore();
  }

  destroy() {
    for (const { el, handler } of this._boundClicks) {
      el.removeEventListener('click', handler);
    }
    this._boundClicks = [];
  }
}
