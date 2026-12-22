/**
 * Global configuration, coordinate space, state constants, and cyberpunk theme tokens
 * for NEON VOID: THE COLLAPSING DIMENSION (G0528).
 */

export const GAME_META = Object.freeze({
  title: 'NEON VOID: THE COLLAPSING DIMENSION',
  code: 'G0528',
  version: '0.1.0-foundation',
});

/**
 * Logical 2D coordinate space (16:9).
 * Origin (0, 0) is top-left; +X points right, +Y points downward.
 */
export const COORDINATE_SYSTEM = Object.freeze({
  width: 1280,
  height: 720,
  aspectRatio: 16 / 9,
  gridSize: 40,
});

export const GAME_STATES = Object.freeze({
  MAIN_MENU: 'MAIN_MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
});

export const PHYSICS_CONFIG = Object.freeze({
  gravity: 1650, // px / s^2
  maxFallSpeed: 980, // px / s
  maxDeltaTime: 0.05, // clamp dt at 50ms to prevent frame-spike tunneling
});

export const DIFFICULTY_CONFIG = Object.freeze({
  EASY: { label: 'EASY', platformCooldown: 0.75 },
  NORMAL: { label: 'NORMAL', platformCooldown: 1.15 },
  HARD: { label: 'HARD', platformCooldown: 1.65 },
});

export const THEME = Object.freeze({
  voidDeep: '#04030c',
  voidNebulaTop: '#0b0620',
  voidNebulaBottom: '#050412',
  gridLine: 'rgba(130, 56, 255, 0.12)',
  gridAccent: 'rgba(0, 240, 255, 0.18)',
  cyan: '#00f0ff',
  cyanGlow: 'rgba(0, 240, 255, 0.65)',
  purple: '#b026ff',
  purpleDeep: '#4c1187',
  purpleGlow: 'rgba(176, 38, 255, 0.65)',
  magenta: '#ff2a85',
  magentaGlow: 'rgba(255, 42, 133, 0.65)',
  textLight: '#eef6ff',
  textMuted: '#98a2c8',
});
