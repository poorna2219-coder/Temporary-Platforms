import { COORDINATE_SYSTEM, THEME } from '../config/constants.js';

/**
 * ResponsiveCanvas manages the HTML5 Canvas element, HiDPI scaling,
 * 2D logical coordinate mapping (1280x720), and the dark space backdrop.
 */
export class ResponsiveCanvas {
  constructor(canvasElement) {
    if (!canvasElement) {
      throw new Error('ResponsiveCanvas requires a valid <canvas> element.');
    }

    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d', { alpha: false });
    if (!this.ctx) {
      throw new Error('Unable to acquire 2D rendering context.');
    }

    this.logicalWidth = COORDINATE_SYSTEM.width;
    this.logicalHeight = COORDINATE_SYSTEM.height;
    this.dpr = 1;
    this.scaleX = 1;
    this.scaleY = 1;

    this.stars = this._createStarfield(95);
    this._onResize = () => this.resize();
    this._resizeObserver = null;

    this.resize();
    window.addEventListener('resize', this._onResize);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this._resizeObserver = new ResizeObserver(this._onResize);
      this._resizeObserver.observe(this.canvas.parentElement);
    }
  }

  /**
   * Synchronize backing store resolution with CSS display size and devicePixelRatio.
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const displayWidth = Math.max(1, Math.round(rect.width || this.logicalWidth));
    const displayHeight = Math.max(1, Math.round(rect.height || this.logicalHeight));

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    const targetWidth = Math.round(displayWidth * this.dpr);
    const targetHeight = Math.round(displayHeight * this.dpr);

    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }

    this.scaleX = this.canvas.width / this.logicalWidth;
    this.scaleY = this.canvas.height / this.logicalHeight;
  }

  /**
   * Reset transform to map logical 2D coordinates (0..1280, 0..720) to physical pixels.
   */
  beginFrame() {
    this.ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
  }

  /**
   * Convert DOM client coordinates (e.g. mouse event) into logical 2D world coordinates.
   */
  screenToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * this.logicalWidth;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * this.logicalHeight;
    return { x, y };
  }

  /**
   * Render the dark space backdrop, nebula accents, starfield, and coordinate grid.
   */
  renderBackdrop(elapsedTime = 0) {
    const { ctx, logicalWidth: w, logicalHeight: h } = this;

    // Deep space vertical gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, THEME.voidNebulaTop);
    bgGrad.addColorStop(0.55, THEME.voidDeep);
    bgGrad.addColorStop(1, THEME.voidNebulaBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle purple & cyan radial nebula glows
    const purpleGlow = ctx.createRadialGradient(w * 0.22, h * 0.28, 10, w * 0.22, h * 0.28, 420);
    purpleGlow.addColorStop(0, 'rgba(176, 38, 255, 0.14)');
    purpleGlow.addColorStop(1, 'rgba(176, 38, 255, 0)');
    ctx.fillStyle = purpleGlow;
    ctx.fillRect(0, 0, w, h);

    const cyanGlow = ctx.createRadialGradient(w * 0.8, h * 0.7, 10, w * 0.8, h * 0.7, 380);
    cyanGlow.addColorStop(0, 'rgba(0, 240, 255, 0.11)');
    cyanGlow.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = cyanGlow;
    ctx.fillRect(0, 0, w, h);

    // Starfield particles
    for (const star of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsedTime * star.twinkleSpeed + star.phase);
      const alpha = star.baseAlpha * twinkle;
      ctx.fillStyle = star.cyan
        ? `rgba(0, 240, 255, ${alpha.toFixed(3)})`
        : `rgba(205, 160, 255, ${alpha.toFixed(3)})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    // Subtle 2D coordinate grid
    const grid = COORDINATE_SYSTEM.gridSize;
    ctx.lineWidth = 1;
    ctx.strokeStyle = THEME.gridLine;
    ctx.beginPath();
    for (let x = grid; x < w; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = grid; y < h; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Horizon energy line accent near bottom
    ctx.strokeStyle = THEME.gridAccent;
    ctx.beginPath();
    ctx.moveTo(0, h - 40);
    ctx.lineTo(w, h - 40);
    ctx.stroke();
  }

  _createStarfield(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * this.logicalWidth,
        y: Math.random() * this.logicalHeight,
        size: i % 5 === 0 ? 2.2 : 1.3,
        baseAlpha: 0.25 + Math.random() * 0.55,
        twinkleSpeed: 0.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        cyan: i % 3 === 0,
      });
    }
    return stars;
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
  }
}
