import { PHYSICS_CONFIG } from '../config/constants.js';

/**
 * GameLoop drives delta-time-based updates and rendering via requestAnimationFrame.
 */
export class GameLoop {
  constructor({ onUpdate, onRender }) {
    if (typeof onUpdate !== 'function' || typeof onRender !== 'function') {
      throw new Error('GameLoop requires onUpdate and onRender callbacks.');
    }

    this.onUpdate = onUpdate;
    this.onRender = onRender;

    this.isRunning = false;
    this.rafId = null;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.deltaTime = 0;
    this.fps = 60;

    this._tick = this._tick.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTimestamp = performance.now();
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _onVisibilityChange() {
    if (!document.hidden) {
      // Reset timestamp so tab-switching does not produce a large delta-time jump
      this.lastTimestamp = performance.now();
    }
  }

  _tick(timestamp) {
    if (!this.isRunning) return;

    const rawDt = Math.max(0, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;

    // Clamp dt to protect physics stability during frame hitches
    const dt = Math.min(rawDt, PHYSICS_CONFIG.maxDeltaTime);
    this.deltaTime = dt;
    this.elapsedTime += dt;

    if (rawDt > 0) {
      const instantFps = 1 / rawDt;
      this.fps = this.fps * 0.9 + instantFps * 0.1;
    }

    this.onUpdate(dt, this.elapsedTime);
    this.onRender(this.elapsedTime);

    this.rafId = requestAnimationFrame(this._tick);
  }
}
