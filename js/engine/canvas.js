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

    this.stars = this._createStarfield(120);
    this.particles = this._createFloatingParticles(42);
    this.ambientPortals = [
      { x: 210, y: 210, radius: 92, speed: 0.45, colorPrimary: THEME.purple, colorSecondary: THEME.cyan },
      { x: 1075, y: 245, radius: 112, speed: -0.36, colorPrimary: THEME.cyan, colorSecondary: THEME.magenta },
      { x: 640, y: 590, radius: 70, speed: 0.52, colorPrimary: THEME.magenta, colorSecondary: THEME.purple },
    ];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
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

  triggerShake(intensity = 6, duration = 0.18) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  updateEffects(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
      }
    }
  }

  /**
   * Reset transform to map logical 2D coordinates (0..1280, 0..720) to physical pixels,
   * applying subtle screen shake when active.
   */
  beginFrame() {
    let ox = 0;
    let oy = 0;
    if (this.shakeTimer > 0) {
      ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
    }
    this.ctx.setTransform(this.scaleX, 0, 0, this.scaleY, ox * this.scaleX, oy * this.scaleY);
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
   * Render the dark space backdrop, nebula accents, parallax starfield, and coordinate grid.
   */
  renderBackdrop(elapsedTime = 0, parallaxX = 0) {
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

    // Starfield particles with subtle horizontal parallax
    for (const star of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsedTime * star.twinkleSpeed + star.phase);
      const alpha = star.baseAlpha * twinkle;
      const sx = ((star.x - parallaxX * (star.size > 1.5 ? 0.04 : 0.02)) % w + w) % w;
      ctx.fillStyle = star.cyan
        ? `rgba(0, 240, 255, ${alpha.toFixed(3)})`
        : `rgba(205, 160, 255, ${alpha.toFixed(3)})`;
      ctx.fillRect(sx, star.y, star.size, star.size);
    }

    // Floating cosmic particles
    this._renderFloatingParticles(elapsedTime);

    // Ambient animated energy portals in the background
    this._renderAmbientPortals(elapsedTime);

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

  _renderFloatingParticles(elapsedTime) {
    const { ctx, logicalWidth: w, logicalHeight: h } = this;
    for (const p of this.particles) {
      const px = ((p.x + elapsedTime * p.vx) % w + w) % w;
      const py = ((p.y + elapsedTime * p.vy + Math.sin(elapsedTime * 1.1 + p.phase) * 14) % h + h) % h;
      const alpha = 0.25 + 0.35 * Math.sin(elapsedTime * p.pulseSpeed + p.phase);

      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0.08, alpha);
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _renderAmbientPortals(elapsedTime) {
    const { ctx } = this;
    for (const portal of this.ambientPortals) {
      const pulse = 0.92 + 0.08 * Math.sin(elapsedTime * 2.1 + portal.x * 0.01);
      const r = portal.radius * pulse;

      ctx.save();
      ctx.translate(portal.x, portal.y);

      // Soft radial core glow
      const coreGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.15);
      coreGrad.addColorStop(0, 'rgba(0, 240, 255, 0.16)');
      coreGrad.addColorStop(0.55, 'rgba(176, 38, 255, 0.1)');
      coreGrad.addColorStop(1, 'rgba(4, 3, 12, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Rotating outer dashed energy ring
      ctx.save();
      ctx.rotate(elapsedTime * portal.speed);
      ctx.strokeStyle = portal.colorPrimary;
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 10]);
      ctx.shadowBlur = 14;
      ctx.shadowColor = portal.colorPrimary;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Counter-rotating inner ring
      ctx.save();
      ctx.rotate(-elapsedTime * portal.speed * 1.45);
      ctx.strokeStyle = portal.colorSecondary;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }
  }

  _createFloatingParticles(count) {
    const palette = [THEME.cyan, THEME.purple, THEME.magenta];
    const particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * this.logicalWidth,
        y: Math.random() * this.logicalHeight,
        vx: (Math.random() - 0.5) * 18,
        vy: -6 - Math.random() * 14,
        radius: 1.2 + Math.random() * 2.2,
        pulseSpeed: 1.2 + Math.random() * 2.0,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      });
    }
    return particles;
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
