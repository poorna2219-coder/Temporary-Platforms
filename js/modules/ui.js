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
    this.hudProgressFill = document.getElementById('hud-progress-fill');
    this.hudProgressPct = document.getElementById('hud-progress-pct');
    this.hudScore = document.getElementById('hud-score');
    this.hudTimer = document.getElementById('hud-timer');
    this.hudCreated = document.getElementById('hud-created');
    this.hudUsed = document.getElementById('hud-used');
    this.hudDeaths = document.getElementById('hud-deaths');
    this.hudEnergyFill = document.getElementById('hud-energy-fill');
    this.hudEnergy = document.getElementById('hud-energy');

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
    this.confirmMenuScreen = document.getElementById('screen-confirm-menu');
    this.introScreen = document.getElementById('screen-intro');
    this.levelTransition = document.getElementById('level-transition');
    this.transitionCode = document.getElementById('transition-code');
    this.transitionName = document.getElementById('transition-name');
    this.activeSubScreen = null;
    this.isConfirmingMenu = false;
    this.isIntroActive = Boolean(this.introScreen?.classList.contains('active'));
    this._transitionTimeout = null;

    this._boundClicks = [];
    this._listenersBound = false;
    this._bindAll();
  }

  _bindAll() {
    if (this._listenersBound) return;
    this._listenersBound = true;
    this._bindButtons();
    this._bindAudioSettings();
    this._bindDifficultySettings();
    this._bindLevelSelect();
    this._bindHoverSounds();
    this._bindIntro();
  }

  _bindIntro() {
    if (!this.introScreen) return;
    const dismiss = () => this.dismissIntro();
    this.introScreen.addEventListener('click', dismiss);
    window.addEventListener(
      'keydown',
      () => {
        if (this.isIntroActive) this.dismissIntro();
      },
      { once: true }
    );
  }

  dismissIntro() {
    if (!this.isIntroActive) return;
    this.isIntroActive = false;
    this.audio?.unlock();
    this.audio?.playClick();
    this.introScreen?.classList.remove('active');
    this.screens[GAME_STATES.MAIN_MENU]?.classList.add('active');
  }

  showLevelTransition(level) {
    if (!this.levelTransition || !level) return;
    if (this.transitionCode) this.transitionCode.textContent = `SECTOR 0${level.id}`;
    if (this.transitionName) this.transitionName.textContent = level.name.toUpperCase();

    this.levelTransition.classList.add('active');
    if (this._transitionTimeout) clearTimeout(this._transitionTimeout);
    this._transitionTimeout = window.setTimeout(() => {
      this.levelTransition.classList.remove('active');
    }, 950);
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
    this._bindButton('btn-restart-hud', () => this.actions.onRestart?.(), true);
    this._bindButton('btn-resume', () => this.actions.onResume?.());
    this._bindButton('btn-restart-pause', () => this.actions.onRestart?.(), true);
    this._bindButton('btn-menu-pause', () => this.openMenuConfirm());
    this._bindButton('btn-confirm-menu-yes', () => {
      this.closeMenuConfirm();
      this.actions.onMainMenu?.();
    });
    this._bindButton('btn-confirm-menu-no', () => this.closeMenuConfirm());
    this._bindButton('btn-next-level', () => this.actions.onNextLevel?.(), true);
    this._bindButton('btn-replay-level', () => this.actions.onRestart?.(), true);
    this._bindButton('btn-menu-complete', () => this.actions.onMainMenu?.());
    this._bindButton('btn-retry', () => this.actions.onRestart?.(), true);
    this._bindButton('btn-menu-gameover', () => this.actions.onMainMenu?.());
  }

  _bindDifficultySettings() {
    const diffBtns = document.querySelectorAll('.diff-btn[data-difficulty]');
    const diffVal = document.getElementById('val-difficulty');
    for (const btn of diffBtns) {
      const handler = () => {
        const diff = btn.getAttribute('data-difficulty') || 'NORMAL';
        this.audio?.playClick();
        for (const b of diffBtns) {
          b.classList.toggle('active', b === btn);
        }
        if (diffVal) diffVal.textContent = diff;
        this.actions.onSetDifficulty?.(diff);
      };
      btn.addEventListener('click', handler);
      this._boundClicks.push({ el: btn, handler });
    }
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
    this.renderLevelSelect();
  }

  /**
   * Dynamically render all levels with lock status, difficulty, stars, best score, and unique accent.
   */
  renderLevelSelect(levels = null, progression = null) {
    const grid = document.getElementById('level-select-grid');
    if (!grid || !levels || !progression) return;

    grid.innerHTML = '';
    levels.forEach((lvl, idx) => {
      const unlocked = progression.isLevelUnlocked(lvl.id);
      const record = progression.getSectorRecord(lvl.id);
      const accent = lvl.accent || THEME.cyan;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `sector-card${unlocked ? '' : ' locked'}`;
      card.style.setProperty('--card-accent', accent);
      card.style.animationDelay = `${idx * 45}ms`;
      card.disabled = !unlocked;

      const starsHtml = [0, 1, 2]
        .map((s) => `<span class="${s < record.bestStars ? 'earned' : ''}">★</span>`)
        .join('');

      card.innerHTML = `
        <div class="sector-top">
          <span class="sector-code">SECTOR 0${lvl.id}</span>
          <span class="sector-diff">${unlocked ? lvl.difficulty : 'LOCKED'}</span>
        </div>
        <span class="sector-name">${lvl.name.toUpperCase()}</span>
        <div class="sector-bottom">
          <span class="sector-stars">${unlocked ? starsHtml : '🔒'}</span>
          <span class="sector-best">${unlocked ? `BEST ${record.bestScore}` : 'COMPLETE PREV'}</span>
        </div>
      `;

      if (unlocked) {
        card.addEventListener('mouseenter', () => this.audio?.playHover());
        card.addEventListener('click', () => {
          this.audio?.playStart();
          this.closeSubScreen();
          this.actions.onSelectSector?.(idx);
        });
      }

      grid.appendChild(card);
    });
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

  openMenuConfirm() {
    this.isConfirmingMenu = true;
    this.screens[GAME_STATES.PAUSED]?.classList.remove('active');
    this.confirmMenuScreen?.classList.add('active');
  }

  closeMenuConfirm() {
    this.isConfirmingMenu = false;
    this.confirmMenuScreen?.classList.remove('active');
    this.screens[GAME_STATES.PAUSED]?.classList.add('active');
  }

  syncState(state, metadata = {}) {
    this.isConfirmingMenu = false;
    this.confirmMenuScreen?.classList.remove('active');

    if (state !== GAME_STATES.MAIN_MENU) {
      this.activeSubScreen = null;
      for (const el of Object.values(this.menuSubScreens)) {
        el?.classList.remove('active');
      }
    }

    // Toggle modal overlays
    for (const [screenState, element] of Object.entries(this.screens)) {
      if (!element) continue;
      element.classList.toggle(
        'active',
        screenState === state && !this.activeSubScreen && !this.isIntroActive
      );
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
      this.levelCompleteMeta.textContent = `${label} stabilized in ${(metadata.completionTime ?? 0).toFixed(1)}s.`;
      this._renderResults(metadata.results);
    }

    if (state === GAME_STATES.GAME_OVER && this.gameOverMeta) {
      this.gameOverMeta.textContent =
        metadata.reason || 'Dimensional collapse terminated the run.';
    }
  }

  _renderResults(results) {
    if (!results) return;

    const starEls = document.querySelectorAll('#results-stars .star');
    starEls.forEach((el, idx) => {
      el.classList.toggle('earned', idx < results.stars);
    });

    const setTxt = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setTxt('res-portal', `+${results.portalPoints}`);
    setTxt('res-speed', `+${results.speedBonus}`);
    setTxt('res-efficiency', `+${results.efficiencyBonus}`);
    setTxt('res-penalty', `-${results.deathPenalty}`);
    setTxt('res-total', String(results.totalScore));
    setTxt(
      'res-best',
      `${results.bestScore} // ${results.bestTime !== null ? results.bestTime.toFixed(1) + 's' : '--.-s'}`
    );

    const achBox = document.getElementById('results-achievements');
    if (achBox) {
      if (results.newlyUnlocked && results.newlyUnlocked.length > 0) {
        achBox.classList.remove('hidden');
        achBox.innerHTML = results.newlyUnlocked
          .map((a) => `<span class="ach-badge" title="${a.desc}">★ ${a.title}</span>`)
          .join('');
      } else {
        achBox.classList.add('hidden');
        achBox.innerHTML = '';
      }
    }
  }

  updateHud({
    sectorCode,
    energyPercent,
    lowEnergy,
    score = 0,
    levelTimer = null,
    createdCount = 0,
    usedCount = 0,
    deaths = 0,
    progress = 0,
  }) {
    if (sectorCode && this.hudSector) {
      this.hudSector.textContent = sectorCode;
    }
    if (this.hudScore) {
      this.hudScore.textContent = String(score).padStart(4, '0');
    }
    if (this.hudTimer) {
      this.hudTimer.textContent = typeof levelTimer === 'number' ? `${levelTimer.toFixed(1)}s` : '∞';
      this.hudTimer.classList.toggle('hud-low-energy', typeof levelTimer === 'number' && levelTimer <= 10);
    }
    if (this.hudCreated) {
      this.hudCreated.textContent = String(createdCount);
    }
    if (this.hudUsed) {
      this.hudUsed.textContent = String(usedCount);
    }
    if (this.hudDeaths) {
      this.hudDeaths.textContent = String(deaths);
    }
    if (this.hudProgressFill && this.hudProgressPct) {
      const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
      this.hudProgressFill.style.width = `${pct}%`;
      this.hudProgressPct.textContent = `${pct}%`;
    }
    if (typeof energyPercent === 'number' && this.hudEnergy) {
      this.hudEnergy.textContent = `${energyPercent}%`;
      this.hudEnergy.classList.toggle('hud-low-energy', Boolean(lowEnergy));
      this.hudEnergy.classList.toggle('hud-cyan', !lowEnergy);
      if (this.hudEnergyFill) {
        this.hudEnergyFill.style.width = `${Math.max(0, Math.min(100, energyPercent))}%`;
        this.hudEnergyFill.classList.toggle('low', Boolean(lowEnergy));
      }
    }
  }

  /**
   * Render subtle canvas-space telemetry, energy meter, and recharge animation.
   */
  renderCanvasTelemetry(
    ctx,
    {
      fps,
      dt,
      player,
      state,
      platformCooldown = 1,
      energyPercent = 100,
      lowEnergy = false,
      isRegenerating = false,
      elapsedTime = 0,
      levelTimer = null,
      platformSize = 'STANDARD',
      platformUsageCount = 0,
    }
  ) {
    if (state === GAME_STATES.MAIN_MENU) return;

    ctx.save();

    if (typeof levelTimer === 'number') {
      const urgent = levelTimer <= 10;
      ctx.font = 'bold 16px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = urgent ? THEME.magenta : THEME.cyan;
      ctx.shadowBlur = 12;
      ctx.shadowColor = urgent ? THEME.magentaGlow : THEME.cyanGlow;
      ctx.fillText(`COLLAPSE IN ${levelTimer.toFixed(1)}s`, 640, 44);
      ctx.shadowBlur = 0;
    }

    ctx.font = '11px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = THEME.textMuted;
    ctx.textBaseline = 'bottom';

    const px = Math.round(player.x);
    const py = Math.round(player.y);
    const ms = (dt * 1000).toFixed(1);
    const text = `POS (${px}, ${py})  |  DT ${ms}ms  |  ${Math.round(fps)} FPS  |  [Q] ${platformSize}  |  USED: ${platformUsageCount}`;
    ctx.fillText(text, 18, 704);

    // [E] Platform Energy Meter & Cooldown Bar
    const barW = 156;
    const barH = 8;
    const barX = 1280 - barW - 18;
    const barY = 694;
    const ready = platformCooldown >= 1 && !lowEnergy;

    ctx.textAlign = 'right';
    if (lowEnergy) {
      const warnPulse = 0.6 + 0.4 * Math.sin(elapsedTime * 10);
      ctx.fillStyle = `rgba(255, 42, 133, ${warnPulse.toFixed(2)})`;
      ctx.fillText(`LOW ENERGY (${energyPercent}%)`, 1280 - 18, 688);
    } else {
      ctx.fillStyle = ready ? THEME.cyan : THEME.purple;
      ctx.fillText(
        ready ? `[E] ENERGY ${energyPercent}%` : `RECHARGING ${energyPercent}%`,
        1280 - 18,
        688
      );
    }

    // Energy bar background
    ctx.fillStyle = 'rgba(14, 16, 44, 0.88)';
    ctx.fillRect(barX, barY, barW, barH);

    // Energy fill
    const fillW = barW * Math.max(0, Math.min(1, energyPercent / 100));
    ctx.fillStyle = lowEnergy ? THEME.magenta : THEME.cyan;
    ctx.fillRect(barX, barY, fillW, barH);

    // Short energy recharge shimmer animation
    if (isRegenerating && fillW > 8) {
      const sweepX = barX + ((elapsedTime * 140) % Math.max(10, fillW - 8));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(sweepX, barY, 8, barH);
    }

    // Thin cooldown indicator line above energy bar
    ctx.fillStyle = platformCooldown >= 1 ? THEME.cyan : THEME.purple;
    ctx.fillRect(barX, barY - 3, barW * Math.max(0, Math.min(1, platformCooldown)), 2);

    ctx.restore();
  }

  destroy() {
    for (const { el, handler } of this._boundClicks) {
      el.removeEventListener('click', handler);
    }
    this._boundClicks = [];
  }
}
