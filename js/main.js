import { COORDINATE_SYSTEM, GAME_STATES } from './config/constants.js';
import { AudioManager } from './engine/audio.js';
import { ResponsiveCanvas } from './engine/canvas.js';
import { InputManager } from './engine/input.js';
import { GameLoop } from './engine/loop.js';
import { CollisionSystem } from './modules/collision.js';
import { GameStateManager } from './modules/gameState.js';
import { HazardManager } from './modules/hazards.js';
import { LevelManager } from './modules/levels.js';
import { PhysicsSystem } from './modules/physics.js';
import { PlatformManager } from './modules/platforms.js';
import { Player } from './modules/player.js';
import { ProgressionManager } from './modules/progression.js';
import { UIManager } from './modules/ui.js';

/**
 * Bootstrap NEON VOID: THE COLLAPSING DIMENSION (G0528) foundation.
 */
class NeonVoidGame {
  constructor() {
    const canvasEl = document.getElementById('game-canvas');

    this.display = new ResponsiveCanvas(canvasEl);
    this.audio = new AudioManager();
    this.input = new InputManager();
    this.stateManager = new GameStateManager(GAME_STATES.MAIN_MENU);
    this.physics = new PhysicsSystem();
    this.collision = new CollisionSystem();
    this.platforms = new PlatformManager();
    this.hazards = new HazardManager();
    this.player = new Player();
    this.levels = new LevelManager();
    this.progression = new ProgressionManager();
    this.fixedDt = 1 / 120;
    this.physicsAccumulator = 0;
    this.levelTimer = null;
    this.sectorElapsed = 0;
    this.activeCheckpoint = null;
    this.score = 0;
    this.deaths = 0;

    this.ui = new UIManager(
      {
        onStart: () => this.startSector(0),
        onSelectSector: (idx) => this.startSector(idx),
        onSetDifficulty: (diff) => this.platforms.setDifficulty(diff),
        onTogglePause: () => this.togglePause(),
        onResume: () => this.resumeGame(),
        onRestart: () => this.startSector(this.levels.currentIndex),
        onNextLevel: () => this.startNextSector(),
        onMainMenu: () => this.goToMainMenu(),
      },
      this.audio
    );

    this.stateManager.subscribe((nextState, _prevState, metadata) => {
      if (nextState !== GAME_STATES.PLAYING) {
        this.input._onBlur();
      }
      this.ui.syncState(nextState, metadata);
    });

    // Load initial preview sector behind the Main Menu
    this.loadSector(0);
    this.ui.syncState(this.stateManager.getState(), {
      sectorCode: this.levels.getCurrentLevel().code,
    });
    this.ui.renderLevelSelect(this.levels.levels, this.progression);

    this.loop = new GameLoop({
      onUpdate: (dt, elapsedTime) => this.update(dt, elapsedTime),
      onRender: (elapsedTime) => this.render(elapsedTime),
    });
  }

  loadSector(index) {
    this.collision.resetContacts();
    this.physicsAccumulator = 0;
    const level = this.levels.loadLevel(index, {
      platformManager: this.platforms,
      hazardManager: this.hazards,
      player: this.player,
    });
    this.levelTimer = typeof level.timeLimit === 'number' ? level.timeLimit : null;
    this.sectorElapsed = 0;
    this.activeCheckpoint = null;
    for (const cp of level.checkpoints ?? []) {
      cp.activated = false;
    }
    this.audio.setAtmosphere(level.atmosphere || 'default');
    return level;
  }

  startSector(index) {
    const level = this.loadSector(index);
    if (index === 0) {
      this.score = 0;
      this.deaths = 0;
    }
    this.stateManager.setState(GAME_STATES.PLAYING, {
      sectorCode: level.code,
    });
    this.ui.showLevelTransition(level);
    this._syncHud(level);
  }

  startNextSector() {
    const nextIndex = this.levels.hasNextLevel() ? this.levels.currentIndex + 1 : 0;
    this.startSector(nextIndex);
  }

  togglePause() {
    const current = this.stateManager.getState();
    if (current === GAME_STATES.PLAYING) {
      this.stateManager.setState(GAME_STATES.PAUSED, {
        sectorCode: this.levels.getCurrentLevel().code,
      });
    } else if (current === GAME_STATES.PAUSED) {
      this.resumeGame();
    }
  }

  resumeGame() {
    if (this.stateManager.is(GAME_STATES.PAUSED)) {
      this.stateManager.setState(GAME_STATES.PLAYING, {
        sectorCode: this.levels.getCurrentLevel().code,
      });
    }
  }

  goToMainMenu() {
    const level = this.loadSector(0);
    this.stateManager.setState(GAME_STATES.MAIN_MENU, {
      sectorCode: level.code,
    });
  }

  update(dt, elapsedTime) {
    const state = this.stateManager.getState();

    // Global state navigation shortcuts
    if (this.input.isPausePressed()) {
      if (state === GAME_STATES.MAIN_MENU && this.ui.activeSubScreen) {
        this.audio.playClick();
        this.ui.closeSubScreen();
      } else if (state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED) {
        this.togglePause();
      }
    } else if (state === GAME_STATES.MAIN_MENU && !this.ui.activeSubScreen && this.input.wasPressed('Enter')) {
      this.audio.playStart();
      this.startSector(0);
    }

    if (state === GAME_STATES.PLAYING) {
      this._updateSimulation(dt, elapsedTime);
    }

    this.display.updateEffects(dt);
    this.input.endFrame();
  }

  _updateSimulation(dt, elapsedTime) {
    const level = this.levels.getCurrentLevel();
    this.sectorElapsed += dt;

    // If player is playing death shatter animation, advance it before respawn/game over
    if (this.player.isDying) {
      this.platforms.update(dt, elapsedTime);
      this.hazards.update(dt, elapsedTime);
      this.levels.update(elapsedTime);
      if (this.player.updateDeath(dt)) {
        if (this.activeCheckpoint) {
          this.player.reset(this.activeCheckpoint);
          this.collision.resetContacts();
        } else {
          this.player.stability = 0;
          this.stateManager.setState(GAME_STATES.GAME_OVER, {
            sectorCode: level.code,
            reason: this._pendingDeathReason || 'Contacted an unstable dimensional hazard.',
          });
        }
      }
      return;
    }

    const activeHazards = this.hazards.getActiveHazards();

    // Cycle platform size with Q
    if (this.input.isCyclePlatformSizePressed()) {
      this.platforms.cycleSize();
      this.audio.playClick();
    }

    // Handle E-key Temporary Platform creation before physics step
    if (this.input.isCreatePlatformPressed()) {
      const result = this.platforms.tryCreateTemporaryPlatform(
        this.player,
        this.collision,
        activeHazards,
        COORDINATE_SYSTEM.width,
        COORDINATE_SYSTEM.height
      );
      if (result.created) {
        this.audio.playPlatformSpawn();
      } else {
        this.audio.playDenied();
      }
    }

    this.platforms.updatePreview(
      this.player,
      this.collision,
      activeHazards,
      COORDINATE_SYSTEM.width,
      COORDINATE_SYSTEM.height
    );

    const collidablePlatforms = this.platforms.getCollidable();

    this.platforms.update(dt, elapsedTime);
    this.hazards.update(dt, elapsedTime);
    this.levels.update(elapsedTime);

    // Countdown timer for timed sectors (e.g. Level 2: SHATTERED CORRIDOR)
    if (this.levelTimer !== null) {
      this.levelTimer = Math.max(0, this.levelTimer - dt);
      if (this.levelTimer <= 0) {
        this.player.stability = 0;
        this.audio.playDefeat();
        this.stateManager.setState(GAME_STATES.GAME_OVER, {
          sectorCode: level.code,
          reason: 'Dimensional collapse: Sector timer expired.',
        });
        return;
      }
    }

    // Fixed-timestep sub-stepping ensures frame-rate-independent physics & collision
    this.physicsAccumulator += dt;
    while (this.physicsAccumulator >= this.fixedDt) {
      const stepDt = this.fixedDt;
      this.physicsAccumulator -= stepDt;

      // 1. Apply input forces & gravity
      const prevVy = this.player.vy;
      this.player.updateInputAndForces(stepDt, this.input, this.physics);
      if (prevVy >= 0 && this.player.vy < -300) {
        this.audio.playJump();
      }

      // 2. Integrate X and resolve horizontal AABB collisions
      this.physics.integrateX(this.player, stepDt);
      this.collision.resolveHorizontal(this.player, collidablePlatforms);

      // 3. Integrate Y and resolve vertical AABB collisions
      this.physics.integrateY(this.player, stepDt);
      const verticalResult = this.collision.resolveVertical(this.player, collidablePlatforms);

      // Signature G0528 mechanic: each temporary platform supports only ONE landing
      if (verticalResult.landed && verticalResult.landedPlatform?.isTemporary) {
        if (this.platforms.triggerTemporaryUse(verticalResult.landedPlatform)) {
          this.score += 100;
          this.audio.playPlatformDestroy();
          this.display.triggerShake(3, 0.1);
        }
      }

      // Update animation state & glowing movement trail
      this.player.updatePostCollision(stepDt);

      // 4. Constrain to horizontal/top world edges and detect void fall
      const fellIntoVoid = this.collision.constrainToBounds(
        this.player,
        COORDINATE_SYSTEM.width,
        COORDINATE_SYSTEM.height
      );

      if (fellIntoVoid) {
        this.deaths += 1;
        if (this.activeCheckpoint) {
          this.player.reset(this.activeCheckpoint);
          this.collision.resetContacts();
          return;
        }
        this.player.stability = 0;
        this.audio.playDefeat();
        this.stateManager.setState(GAME_STATES.GAME_OVER, {
          sectorCode: level.code,
          reason: 'Fell beyond the collapsing void boundary.',
        });
        return;
      }

      // 5. Edge-triggered hazard overlap check
      const hitHazard = this.collision.detectHazardContact(
        this.player,
        this.hazards.getActiveHazards()
      );
      if (hitHazard) {
        this.deaths += 1;
        this._pendingDeathReason = 'Contacted an unstable dimensional hazard.';
        this.audio.playHazardHit();
        this.display.triggerShake(7, 0.22);
        this.player.startDeath();
        return;
      }

      // 6. Checkpoint activation check
      for (const cp of this.levels.getCheckpoints()) {
        if (!cp.activated && this.collision.intersects(this.player, cp)) {
          cp.activated = true;
          this.activeCheckpoint = cp.spawn;
          this.audio.playPlatformSpawn();
        }
      }

      // 7. Sector exit portal check (supports single or dual destination targets)
      const portals = this.levels.getPortals();
      if (portals.some((portal) => this.collision.isInsidePortal(this.player, portal))) {
        const results = this.progression.evaluateRun({
          sectorId: level.id,
          completionTime: this.sectorElapsed,
          platformsCreated: this.platforms.usageCount,
          platformsUsed: this.platforms.usedCount,
          deaths: this.deaths,
        });
        this.score += results.totalScore;
        this.audio.playPortal();
        this.audio.playReward();
        this.display.triggerShake(4, 0.15);
        this.stateManager.setState(GAME_STATES.LEVEL_COMPLETE, {
          sectorCode: level.code,
          completionTime: this.sectorElapsed,
          results,
        });
        this.ui.renderLevelSelect(this.levels.levels, this.progression);
        return;
      }
    }

    this._syncHud(level);
  }

  _syncHud(level) {
    const portals = this.levels.getPortals();
    const targetX = portals.length > 0 ? portals[0].x : 1180;
    const startX = level.spawn?.x ?? 60;
    const progress = (this.player.x - startX) / Math.max(1, targetX - startX);

    this.ui.updateHud({
      sectorCode: level.code,
      energyPercent: this.platforms.getEnergyPercent(),
      lowEnergy: this.platforms.isLowEnergy(),
      score: this.score,
      levelTimer: this.levelTimer,
      createdCount: this.platforms.usageCount,
      usedCount: this.platforms.usedCount,
      deaths: this.deaths,
      progress,
    });
  }

  render(elapsedTime) {
    this.display.beginFrame();
    const { ctx } = this.display;

    this.display.renderBackdrop(elapsedTime, this.player.x);
    this.platforms.render(ctx, elapsedTime);
    this.hazards.render(ctx, elapsedTime);
    this.levels.renderPortal(ctx, elapsedTime);
    this.player.render(ctx, elapsedTime, this.platforms.getCollidable());

    this.ui.renderCanvasTelemetry(ctx, {
      fps: this.loop.fps,
      dt: this.loop.deltaTime,
      player: this.player,
      state: this.stateManager.getState(),
      platformCooldown: this.platforms.getCooldownProgress(),
      energyPercent: this.platforms.getEnergyPercent(),
      lowEnergy: this.platforms.isLowEnergy(),
      isRegenerating: this.platforms.isRegenerating,
      elapsedTime,
      levelTimer: this.levelTimer,
      platformSize: this.platforms.getCurrentSize().key,
      platformUsageCount: this.platforms.usageCount,
    });
  }

  start() {
    this.loop.start();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new NeonVoidGame();
  game.start();
});
