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
    this.fixedDt = 1 / 120;
    this.physicsAccumulator = 0;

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
      this.ui.syncState(nextState, metadata);
    });

    // Load initial preview sector behind the Main Menu
    this.loadSector(0);
    this.ui.syncState(this.stateManager.getState(), {
      sectorCode: this.levels.getCurrentLevel().code,
    });

    this.loop = new GameLoop({
      onUpdate: (dt, elapsedTime) => this.update(dt, elapsedTime),
      onRender: (elapsedTime) => this.render(elapsedTime),
    });
  }

  loadSector(index) {
    this.collision.resetContacts();
    this.physicsAccumulator = 0;
    return this.levels.loadLevel(index, {
      platformManager: this.platforms,
      hazardManager: this.hazards,
      player: this.player,
    });
  }

  startSector(index) {
    const level = this.loadSector(index);
    this.stateManager.setState(GAME_STATES.PLAYING, {
      sectorCode: level.code,
    });
    this.ui.updateHud({
      sectorCode: level.code,
      state: GAME_STATES.PLAYING,
      stability: this.player.stability,
      energyPercent: this.platforms.getEnergyPercent(),
      lowEnergy: this.platforms.isLowEnergy(),
    });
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

    this.input.endFrame();
  }

  _updateSimulation(dt, elapsedTime) {
    const level = this.levels.getCurrentLevel();

    // Handle E-key Temporary Platform creation before physics step
    if (this.input.isCreatePlatformPressed()) {
      const result = this.platforms.tryCreateTemporaryPlatform(
        this.player,
        this.collision,
        COORDINATE_SYSTEM.width,
        COORDINATE_SYSTEM.height
      );
      if (result.created) {
        this.audio.playPlatformSpawn();
      } else {
        this.audio.playDenied();
      }
    }

    const collidablePlatforms = this.platforms.getCollidable();

    this.platforms.update(dt, elapsedTime);
    this.hazards.update(dt, elapsedTime);

    // Fixed-timestep sub-stepping ensures frame-rate-independent physics & collision
    this.physicsAccumulator += dt;
    while (this.physicsAccumulator >= this.fixedDt) {
      const stepDt = this.fixedDt;
      this.physicsAccumulator -= stepDt;

      // 1. Apply input forces & gravity
      this.player.updateInputAndForces(stepDt, this.input, this.physics);

      // 2. Integrate X and resolve horizontal AABB collisions
      this.physics.integrateX(this.player, stepDt);
      this.collision.resolveHorizontal(this.player, collidablePlatforms);

      // 3. Integrate Y and resolve vertical AABB collisions
      this.physics.integrateY(this.player, stepDt);
      const verticalResult = this.collision.resolveVertical(this.player, collidablePlatforms);

      // Signature G0528 mechanic: each temporary platform supports only ONE landing
      if (verticalResult.landed && verticalResult.landedPlatform?.isTemporary) {
        this.platforms.triggerTemporaryUse(verticalResult.landedPlatform);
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
        this.player.stability = 0;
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
        this.player.stability = 0;
        this.stateManager.setState(GAME_STATES.GAME_OVER, {
          sectorCode: level.code,
          reason: 'Contacted an unstable dimensional rift.',
        });
        return;
      }

      // 6. Sector exit portal check
      if (this.collision.isInsidePortal(this.player, level.portal)) {
        this.stateManager.setState(GAME_STATES.LEVEL_COMPLETE, {
          sectorCode: level.code,
        });
        return;
      }
    }

    this.ui.updateHud({
      sectorCode: level.code,
      state: GAME_STATES.PLAYING,
      stability: this.player.stability,
      energyPercent: this.platforms.getEnergyPercent(),
      lowEnergy: this.platforms.isLowEnergy(),
    });
  }

  render(elapsedTime) {
    this.display.beginFrame();
    const { ctx } = this.display;

    this.display.renderBackdrop(elapsedTime);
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
