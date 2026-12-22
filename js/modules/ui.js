import { GAME_STATES, THEME } from '../config/constants.js';

/**
 * UIManager synchronizes DOM overlays and HUD readouts with GameStateManager,
 * and draws lightweight engine telemetry on the 2D canvas.
 */
export class UIManager {
  constructor(actions = {}, audio = null) {
    this.actions = actions;
    this.audio = audio;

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

    this.menuSubScreens = {
      levelSelect: document.getElementById('screen-level-select'),
      howToPlay: document.getElementById('screen-how-to-play'),
      settings: document.getElementById('screen-settings'),
      credits: document.getElementById('screen-credits'),
    };
    this.activeSubScreen = null;

    this._boundClicks = [];
    this._bindButtons();
    this._bindAudioSettings();
    this._bindLevelSelect();
    this._bindHoverSounds();
  }

  _bindButton(id, handler, isStart = false) {
    const el = document.getElementById(id);
    if (!el || typeof handler !== 'function') return;
    const wrapped = () => {
      if (isStart) {
        this.audio?.playStart();
      } else {
        this.audio?.playClick();
      }
      handler();
    };
    el.addEventListener('click', wrapped);
    this._boundClicks.push({ el, handler: wrapped });
  }

  _bindButtons() {
    this._bindButton('btn-start', () => this.actions.onStart?.(), true);
    this._bindButton('btn-level-select', () => this.openSubScreen('levelSelect'));
    this._bindButton('btn-how-to-play', () => this.openSubScreen('howToPlay'));
    this._bindButton('btn-settings', () => this.openSubScreen('settings'));
    this._bindButton('btn-credits', () => this.openSubScreen('credits'));

    this._bindButton('btn-back-levels', () => this.closeSubScreen());
    this._bindButton('btn-back-howto', () => this.closeSubScreen());
    this._bindButton('btn-back-settings', () => this.closeSubScreen());
    this._bindButton('btn-back-credits', () => this.closeSubScreen());

    this._bindButton('btn-pause-hud', () => this.actions.onTogglePause?.());
    this._bindButton('btn-resume', () => this.actions.onResume?.());
    this._bindButton('btn-restart-pause', () => this.actions.onRestart?.(), true);
    this._bindButton('btn-menu-pause', () => this.actions.onMainMenu?.());
    this._bindButton('btn-next-level', () => this.actions.onNextLevel?.(), true);
    this._bindButton('btn-menu-complete', () => this.actions.onMainMenu?.());
    this._bindButton('btn-retry', () => this.actions.onRestart?.(), true);
    this._bindButton('btn-menu-gameover', () => this.actions.onMainMenu?.());
  }

  _bindHoverSounds() {
    const buttons = document.querySelectorAll('.neon-btn, .sector-card, .mute-btn, .hud-icon-btn');
    for (const btn of buttons) {
      btn.addEventListener('mouseenter', () => {
        this.audio?.playHover();
      });
    }
  }

  _bindLevelSelect() {
    const cards = document.querySelectorAll('.sector-card[data-sector-index]');
    for (const card of cards) {
      const handler = () => {
        const idx = Number(card.getAttribute('data-sector-index') || 0);
        this.audio?.playStart();
        this.closeSubScreen();
        this.actions.onSelectSector?.(idx);
      };
      card.addEventListener('click', handler);
      this._boundClicks.push({ el: card, handler });
    }
  }

  _bindAudioSettings() {
    if (!this.audio) return;

    const musicSlider = document.getElementById('slider-music');
    const sfxSlider = document.getElementById('slider-sfx');
    const musicVal = document.getElementById('val-music');
    const sfxVal = document.getElementById('val-sfx');
    const muteMusicBtn = document.getElementById('btn-mute-music');
    const muteSfxBtn = document.getElementById('btn-mute-sfx');

    const syncAudioUI = () => {
      if (musicSlider) musicSlider.value = String(Math.round(this.audio.musicVolume * 100));
      if (sfxSlider) sfxSlider.value = String(Math.round(this.audio.sfxVolume * 100));
      if (musicVal) {
        musicVal.textContent = this.audio.musicMuted
          ? 'MUTED'
          : `${Math.round(this.audio.musicVolume * 100)}%`;
      }
      if (sfxVal) {
        sfxVal.textContent = this.audio.sfxMuted
          ? 'MUTED'
          : `${Math.round(this.audio.sfxVolume * 100)}%`;
      }
      if (muteMusicBtn) {
        muteMusicBtn.textContent = this.audio.musicMuted ? 'UNMUTE' : 'MUTE';
        muteMusicBtn.classList.toggle('muted', this.audio.musicMuted);
      }
      if (muteSfxBtn) {
        muteSfxBtn.textContent = this.audio.sfxMuted ? 'UNMUTE' : 'MUTE';
        muteSfxBtn.classList.toggle('muted', this.audio.sfxMuted);
      }
    };

    syncAudioUI();

    musicSlider?.addEventListener('input', (e) => {
      this.audio.unlock();
      this.audio.setMusicVolume(Number(e.target.value) / 100);
      syncAudioUI();
    });

    sfxSlider?.addEventListener('input', (e) => {
      this.audio.unlock();
      this.audio.setSfxVolume(Number(e.target.value) / 100);
      syncAudioUI();
    });

    muteMusicBtn?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.toggleMusicMute();
      this.audio.playClick();
      syncAudioUI();
    });

    muteSfxBtn?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.toggleSfxMute();
      this.audio.playClick();
      syncAudioUI();
    });
  }

  openSubScreen(key) {
    if (!this.menuSubScreens[key]) return;
    this.activeSubScreen = key;
    this.screens[GAME_STATES.MAIN_MENU]?.classList.remove('active');
    for (const [k, el] of Object.entries(this.menuSubScreens)) {
      el?.classList.toggle('active', k === key);
    }
  }

  closeSubScreen() {
    this.activeSubScreen = null;
    for (const el of Object.values(this.menuSubScreens)) {
      el?.classList.remove('active');
    }
    this.screens[GAME_STATES.MAIN_MENU]?.classList.add('active');
  }

  syncState(state, metadata = {}) {
    if (state !== GAME_STATES.MAIN_MENU) {
      this.activeSubScreen = null;
      for (const el of Object.values(this.menuSubScreens)) {
        el?.classList.remove('active');
      }
    }

    // Toggle modal overlays
    for (const [screenState, element] of Object.entries(this.screens)) {
      if (!element) continue;
      element.classList.toggle('active', screenState === state && !this.activeSubScreen);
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
   * Render subtle canvas-space telemetry and Temporary Platform cooldown bar.
   */
  renderCanvasTelemetry(ctx, { fps, dt, player, state, platformCooldown = 1 }) {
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

    // [E] Temporary Platform readiness indicator
    const barW = 130;
    const barH = 6;
    const barX = 1280 - barW - 18;
    const barY = 696;
    const ready = platformCooldown >= 1;

    ctx.fillStyle = ready ? THEME.cyan : THEME.textMuted;
    ctx.textAlign = 'right';
    ctx.fillText(ready ? '[E] PLATFORM READY' : '[E] RECHARGING', 1280 - 18, 690);

    ctx.fillStyle = 'rgba(14, 16, 44, 0.85)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = ready ? THEME.cyan : THEME.purple;
    ctx.fillRect(barX, barY, barW * Math.max(0, Math.min(1, platformCooldown)), barH);

    ctx.restore();
  }

  destroy() {
    for (const { el, handler } of this._boundClicks) {
      el.removeEventListener('click', handler);
    }
    this._boundClicks = [];
  }
}
